/**
 * Voice AI Sales Agent - Express Server
 * 
 * Main server entry point with health checks and webhooks
 */

import express, { Request, Response } from 'express';
import { createServer } from 'http';
import { Server as WebSocketServer } from 'ws';
import { config } from './config';
import { TwilioCallHandler } from './core/twilio';
import { GeminiLiveClient } from './core/gemini';
import { SessionManager } from './core/session';
import { getRedisClient, checkRedisHealth } from './services/redis';
import { MetricsCollector } from './services/analytics';
import { ToolExecutor } from './services/tools';

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize services
const twilioHandler = new TwilioCallHandler();
const sessionManager = new SessionManager();
const metricsCollector = new MetricsCollector();
const toolExecutor = new ToolExecutor();

// Register mock handlers for testing
toolExecutor.registerMockHandlers();

// Active Gemini sessions per call
const geminiSessions: Map<string, GeminiLiveClient> = new Map();

/**
 * Health check endpoint
 */
app.get('/health', async (req: Request, res: Response) => {
  const redisHealthy = await checkRedisHealth();
  
  const healthStatus = {
    status: redisHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    components: {
      server: 'healthy',
      redis: redisHealthy ? 'healthy' : 'unhealthy',
      activeCalls: twilioHandler.getActiveStreamCount(),
      activeSessions: sessionManager.getActiveSessionCount(),
    },
    metrics: metricsCollector.getSummary(),
  };
  
  res.status(redisHealthy ? 200 : 503).json(healthStatus);
});

/**
 * Metrics endpoint (Prometheus format)
 */
app.get('/metrics', (req: Request, res: Response) => {
  const summary = metricsCollector.getSummary();
  const vadMetrics = metricsCollector.getVADMetrics();
  
  const metrics = `
# HELP voice_ai_calls_total Total number of calls
# TYPE voice_ai_calls_total counter
voice_ai_calls_total ${summary.totalCalls}

# HELP voice_ai_latency_avg_ms Average latency in milliseconds
# TYPE voice_ai_latency_avg_ms gauge
voice_ai_latency_avg_ms ${summary.averageLatencyMs.toFixed(2)}

# HELP voice_ai_latency_p95_ms P95 latency in milliseconds
# TYPE voice_ai_latency_p95_ms gauge
voice_ai_latency_p95_ms ${summary.p95LatencyMs.toFixed(2)}

# HELP voice_ai_interruptions_total Total interruptions
# TYPE voice_ai_interruptions_total counter
voice_ai_interruptions_total ${vadMetrics.interruptionCount}

# HELP voice_ai_active_calls Current active calls
# TYPE voice_ai_active_calls gauge
voice_ai_active_calls ${twilioHandler.getActiveStreamCount()}
`.trim();
  
  res.type('text/plain').send(metrics);
});

/**
 * Twilio voice webhook
 */
app.post('/webhook/voice', (req: Request, res: Response) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers.host;
  const streamUrl = `wss://${host}/webhook/media`;
  
  twilioHandler.handleVoiceWebhook(req, res, streamUrl);
});

/**
 * Twilio status webhook
 */
app.post('/webhook/status', (req: Request, res: Response) => {
  twilioHandler.handleStatusWebhook(req, res);
});

/**
 * Set up event handlers
 */
function setupEventHandlers(): void {
  // Handle new calls
  twilioHandler.on('callStarted', async (callSid: string, from: string, to: string) => {
    console.log(`Server: Call started - ${callSid} from ${from}`);
    metricsCollector.startCall(callSid);
    
    // Check for existing session (returning caller)
    const existingToken = await sessionManager.getResumptionToken(from);
    
    // Create Gemini session
    const geminiClient = new GeminiLiveClient();
    geminiSessions.set(callSid, geminiClient);
    
    // Set up Gemini event handlers
    geminiClient.on('audio', (audioData: string) => {
      twilioHandler.sendAudioToStream(callSid, audioData);
    });
    
    geminiClient.on('interrupted', () => {
      console.log(`Server: Interruption detected for ${callSid}`);
      twilioHandler.clearStreamBuffer(callSid);
      metricsCollector.recordInterruption(callSid);
    });
    
    geminiClient.on('sessionResumption', async (handle: string) => {
      await sessionManager.updateSessionToken(from, handle);
    });
    
    geminiClient.on('error', (error: Error) => {
      console.error(`Server: Gemini error for ${callSid}:`, error);
    });
    
    // Connect to Gemini
    try {
      await geminiClient.connect(existingToken);
      
      // Create or resume session
      if (existingToken) {
        console.log(`Server: Resuming session for ${from}`);
      } else {
        await sessionManager.createSession(from, geminiClient.getResumptionHandle() || '');
      }
    } catch (error) {
      console.error(`Server: Failed to connect Gemini for ${callSid}:`, error);
    }
  });
  
  // Handle audio from Twilio
  twilioHandler.on('audioReceived', async (callSid: string, audioData: { data: string; mimeType: string }) => {
    const geminiClient = geminiSessions.get(callSid);
    if (geminiClient && geminiClient.connected) {
      const startTime = Date.now();
      await geminiClient.sendAudio(audioData);
      metricsCollector.recordLatency(callSid, Date.now() - startTime);
    }
  });
  
  // Handle call ended
  twilioHandler.on('callEnded', async (callSid: string) => {
    console.log(`Server: Call ended - ${callSid}`);
    
    // Disconnect Gemini session
    const geminiClient = geminiSessions.get(callSid);
    if (geminiClient) {
      await geminiClient.disconnect();
      geminiSessions.delete(callSid);
    }
    
    // End metrics tracking
    metricsCollector.endCall(callSid);
  });
}

/**
 * Start the server
 */
async function startServer(): Promise<void> {
  // Initialize Redis
  try {
    const redis = getRedisClient();
    await sessionManager.initialize(redis);
    console.log('Server: Redis initialized');
  } catch (error) {
    console.warn('Server: Redis not available, using in-memory sessions');
  }
  
  // Set up event handlers
  setupEventHandlers();
  
  // Create HTTP server
  const server = createServer(app);
  
  // Create WebSocket server for media streams
  const wss = new WebSocketServer({ server, path: '/webhook/media' });
  
  wss.on('connection', (ws) => {
    console.log('Server: WebSocket connection established');
    twilioHandler.handleMediaStream(ws);
  });
  
  // Start listening
  server.listen(config.server.port, config.server.host, () => {
    console.log(`Server: Listening on ${config.server.host}:${config.server.port}`);
    console.log(`Server: Health check at http://${config.server.host}:${config.server.port}/health`);
  });
  
  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('Server: Shutting down...');
    twilioHandler.closeAllStreams();
    for (const client of geminiSessions.values()) {
      await client.disconnect();
    }
    server.close();
    process.exit(0);
  });
}

// Start server if this is the main module
if (require.main === module) {
  startServer().catch(console.error);
}

export { app, startServer };

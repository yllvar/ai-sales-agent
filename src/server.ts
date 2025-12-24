/**
 * Voice AI Sales Agent - Express Server
 * Version: 1.0.1 - Redis Railway Integration
 * 
 * Main server entry point with health checks and webhooks
 */

import express, { Request, Response, NextFunction } from 'express';
import { createServer } from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import { config } from './config';
import { TwilioCallHandler, generateStreamTwiML, twilioValidationMiddleware } from './core/twilio';
import { SessionManager } from './core/session';
import { AudioBridge } from './core/bridge';
import { getRedisClient, checkRedisHealth } from './services/redis';
import { MetricsCollector } from './services/analytics';
import { ToolExecutor } from './services/tools';
import { LatencyOptimizer, MemoryManager } from './services/performance';
import { Logger } from './services/logging';
import { 
  HealthChecker, 
  createRedisHealthCheck, 
  createMemoryHealthCheck,
  createTwilioHealthCheck 
} from './services/monitoring';

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize services
const twilioHandler = new TwilioCallHandler();
const sessionManager = new SessionManager();
const metricsCollector = new MetricsCollector();
const toolExecutor = new ToolExecutor();

// Phase 4: Performance & Monitoring services
const logger = new Logger({ level: 'info', pretty: process.env.NODE_ENV !== 'production' });
const latencyOptimizer = new LatencyOptimizer({ targetTTFB: 300 });
const memoryManager = new MemoryManager();
const healthChecker = new HealthChecker(30000); // 30s interval

// Register mock handlers for testing
toolExecutor.registerMockHandlers();

// Initialize audio bridge
const audioBridge = new AudioBridge(
  twilioHandler,
  sessionManager,
  metricsCollector,
  toolExecutor
);

/**
 * Health check endpoint (enhanced with HealthChecker)
 */
app.get('/health', async (req: Request, res: Response) => {
  const systemHealth = healthChecker.getSystemHealth({
    activeCalls: twilioHandler.getActiveStreamCount(),
    totalCalls: metricsCollector.getSummary().totalCalls,
    averageLatency: metricsCollector.getSummary().averageLatencyMs,
    errorRate: 0,
  });
  
  const memoryHealth = memoryManager.getHealthStatus();
  
  const healthStatus = {
    ...systemHealth,
    memory: memoryHealth,
    activeSessions: sessionManager.getActiveSessionCount(),
    uptime: healthChecker.getFormattedUptime(),
  };
  
  const statusCode = systemHealth.status === 'healthy' ? 200 : 
                     systemHealth.status === 'degraded' ? 200 : 503;
  
  res.status(statusCode).json(healthStatus);
});

/**
 * Metrics endpoint (Prometheus format - enhanced)
 */
app.get('/metrics', (req: Request, res: Response) => {
  const summary = metricsCollector.getSummary();
  const vadMetrics = metricsCollector.getVADMetrics();
  const memoryStats = memoryManager.getMemoryStats();
  const bufferStats = memoryManager.getBufferPoolStats();
  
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

# HELP voice_ai_heap_used_bytes Heap memory used
# TYPE voice_ai_heap_used_bytes gauge
voice_ai_heap_used_bytes ${memoryStats.heapUsed}

# HELP voice_ai_heap_total_bytes Total heap memory
# TYPE voice_ai_heap_total_bytes gauge
voice_ai_heap_total_bytes ${memoryStats.heapTotal}

# HELP voice_ai_buffer_pool_available Available buffers in pool
# TYPE voice_ai_buffer_pool_available gauge
voice_ai_buffer_pool_available ${bufferStats.available}

# HELP voice_ai_buffer_pool_in_use Buffers currently in use
# TYPE voice_ai_buffer_pool_in_use gauge
voice_ai_buffer_pool_in_use ${bufferStats.inUse}

# HELP voice_ai_uptime_seconds Server uptime in seconds
# TYPE voice_ai_uptime_seconds gauge
voice_ai_uptime_seconds ${healthChecker.getUptime()}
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
 * Set up AudioBridge event handlers
 */
function setupEventHandlers(): void {
  // AudioBridge handles all Twilio-Gemini communication
  // These are additional logging/monitoring handlers
  
  audioBridge.on('callConnected', (callSid: string) => {
    logger.callStart(callSid, '', '');
    latencyOptimizer.startTimer(callSid, 'ttfb');
  });
  
  audioBridge.on('callDisconnected', (callSid: string) => {
    const metrics = latencyOptimizer.getAverageMetrics(callSid);
    logger.callEnd(callSid, 0, metrics ? { avgLatency: metrics.totalLatency } : {});
    latencyOptimizer.clearMetrics(callSid);
  });
  
  audioBridge.on('interrupted', (callSid: string) => {
    logger.info('Interruption handled', { callSid, event: 'interruption' });
  });
  
  audioBridge.on('stageChanged', (callSid: string, stage: string) => {
    logger.info('Conversation stage changed', { callSid, stage, event: 'stage_change' });
  });
  
  audioBridge.on('error', (callSid: string, error: Error) => {
    logger.error('Call error', error, { callSid });
  });
  
  // Latency warning handler
  latencyOptimizer.on('latencyWarning', (callSid: string, metrics: any) => {
    logger.warn('Latency target exceeded', { callSid, ...metrics });
  });
  
  // Memory warning handlers
  memoryManager.on('memoryWarning', (stats: any) => {
    logger.warn('Memory usage warning', stats);
  });
  
  memoryManager.on('memoryCritical', (stats: any) => {
    logger.error('Memory usage critical', undefined, stats);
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
    logger.info('Redis initialized');
    
    // Register Redis health check
    healthChecker.registerCheck('redis', createRedisHealthCheck(() => redis));
  } catch (error) {
    logger.warn('Redis not available, using in-memory sessions');
  }
  
  // Register health checks
  healthChecker.registerCheck('memory', createMemoryHealthCheck());
  healthChecker.registerCheck('twilio', createTwilioHealthCheck(() => twilioHandler.getActiveStreamCount()));
  
  // Start health checker and memory monitoring
  healthChecker.start();
  memoryManager.startMonitoring();
  
  // Set up event handlers
  setupEventHandlers();
  
  // Create HTTP server
  const server = createServer(app);
  
  // Create WebSocket server for media streams
  const wss = new WebSocketServer({ server, path: '/webhook/media' });
  
  wss.on('connection', (ws: WebSocket) => {
    logger.info('WebSocket connection established');
    twilioHandler.handleMediaStream(ws);
  });
  
  // Start listening
  server.listen(config.server.port, config.server.host, () => {
    logger.info('Server started', {
      host: config.server.host,
      port: config.server.port,
      healthEndpoint: `http://${config.server.host}:${config.server.port}/health`,
      metricsEndpoint: `http://${config.server.host}:${config.server.port}/metrics`,
    });
  });
  
  // Graceful shutdown
  process.on('SIGTERM', async () => {
    logger.info('Server shutting down...');
    healthChecker.stop();
    memoryManager.stopMonitoring();
    await audioBridge.disconnectAll();
    server.close();
    process.exit(0);
  });
}

// Start server automatically
startServer().catch(console.error);

export { app, startServer };

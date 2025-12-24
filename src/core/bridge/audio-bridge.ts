/**
 * Voice AI Sales Agent - Audio Bridge
 * 
 * Bidirectional audio bridge between Twilio and Gemini
 */

import { EventEmitter } from 'events';
import { GeminiLiveClient } from '../gemini';
import { TwilioCallHandler } from '../twilio';
import { SessionManager, ResumptionHandler } from '../session';
import { VADManager } from '../vad';
import { MetricsCollector } from '../../services/analytics';
import { ToolExecutor } from '../../services/tools';
import { processTwilioToGemini, processGeminiToTwilio } from '../audio';
import { FunctionCall, ConversationStage } from '../../types';

export interface AudioBridgeEvents {
  callConnected: (callSid: string) => void;
  callDisconnected: (callSid: string) => void;
  audioSent: (callSid: string, direction: 'toGemini' | 'toTwilio') => void;
  interrupted: (callSid: string) => void;
  stageChanged: (callSid: string, stage: ConversationStage) => void;
  error: (callSid: string, error: Error) => void;
}

interface ActiveCall {
  callSid: string;
  phoneNumber: string;
  geminiClient: GeminiLiveClient;
  vadManager: VADManager;
  startTime: number;
  audioChunkCount: number;
  isConnected: boolean;
  currentStage: ConversationStage;
}

/**
 * AudioBridge manages the connection between Twilio calls and Gemini sessions
 */
export class AudioBridge extends EventEmitter {
  private twilioHandler: TwilioCallHandler;
  private sessionManager: SessionManager;
  private metricsCollector: MetricsCollector;
  private toolExecutor: ToolExecutor;
  private activeCalls: Map<string, ActiveCall> = new Map();

  constructor(
    twilioHandler: TwilioCallHandler,
    sessionManager: SessionManager,
    metricsCollector: MetricsCollector,
    toolExecutor: ToolExecutor
  ) {
    super();
    this.twilioHandler = twilioHandler;
    this.sessionManager = sessionManager;
    this.metricsCollector = metricsCollector;
    this.toolExecutor = toolExecutor;
    
    this.setupTwilioHandlers();
  }

  /**
   * Set up Twilio event handlers
   */
  private setupTwilioHandlers(): void {
    // Handle new incoming calls
    this.twilioHandler.on('callStarted', async (callSid: string, from: string, to: string) => {
      await this.handleNewCall(callSid, from, to);
    });

    // Handle audio from Twilio
    this.twilioHandler.on('audioReceived', async (callSid: string, audioData: { data: string; mimeType: string }) => {
      await this.forwardAudioToGemini(callSid, audioData);
    });

    // Handle call ended
    this.twilioHandler.on('callEnded', async (callSid: string) => {
      await this.handleCallEnded(callSid);
    });

    // Handle errors
    this.twilioHandler.on('error', (callSid: string, error: Error) => {
      console.error(`AudioBridge: Twilio error for ${callSid}:`, error);
      this.emit('error', callSid, error);
    });
  }

  /**
   * Handle a new incoming call
   */
  private async handleNewCall(callSid: string, from: string, to: string): Promise<void> {
    console.log(`AudioBridge: New call ${callSid} from ${from}`);
    
    // Start metrics tracking
    this.metricsCollector.startCall(callSid);

    // Check for existing session (returning caller)
    const existingSession = await this.sessionManager.getSession(from);
    const resumeHandle = existingSession?.token || null;

    // Create Gemini client
    const geminiClient = new GeminiLiveClient();
    
    // Create VAD manager for this call
    const vadManager = new VADManager();
    vadManager.updateForStage('greeting');
    
    // Set up Gemini event handlers
    this.setupGeminiHandlers(callSid, from, geminiClient);

    // Store active call
    const activeCall: ActiveCall = {
      callSid,
      phoneNumber: from,
      geminiClient,
      vadManager,
      startTime: Date.now(),
      audioChunkCount: 0,
      isConnected: false,
      currentStage: 'greeting',
    };
    this.activeCalls.set(callSid, activeCall);

    // Connect to Gemini
    try {
      await geminiClient.connect(resumeHandle);
      activeCall.isConnected = true;
      
      // Create or update session
      if (resumeHandle) {
        console.log(`AudioBridge: Resuming session for ${from}`);
      } else {
        await this.sessionManager.createSession(from, geminiClient.getResumptionHandle() || '');
      }
      
      this.emit('callConnected', callSid);
    } catch (error) {
      console.error(`AudioBridge: Failed to connect Gemini for ${callSid}:`, error);
      this.emit('error', callSid, error as Error);
    }
  }

  /**
   * Set up Gemini event handlers for a call
   */
  private setupGeminiHandlers(callSid: string, phoneNumber: string, geminiClient: GeminiLiveClient): void {
    // Handle audio from Gemini
    geminiClient.on('audio', (audioData: string) => {
      this.forwardAudioToTwilio(callSid, audioData);
    });

    // Handle interruption
    geminiClient.on('interrupted', () => {
      console.log(`AudioBridge: Interruption detected for ${callSid}`);
      this.twilioHandler.clearStreamBuffer(callSid);
      this.metricsCollector.recordInterruption(callSid);
      this.emit('interrupted', callSid);
    });

    // Handle session resumption token update
    geminiClient.on('sessionResumption', async (handle: string) => {
      await this.sessionManager.updateSessionToken(phoneNumber, handle);
    });

    // Handle GoAway (connection about to close)
    geminiClient.on('goAway', async (timeLeft: number) => {
      console.log(`AudioBridge: GoAway received for ${callSid}, ${timeLeft}ms remaining`);
      // Schedule reconnection before connection closes
      setTimeout(async () => {
        await this.reconnectGemini(callSid);
      }, Math.max(timeLeft - 2000, 0));
    });

    // Handle messages for tool calls
    geminiClient.on('message', async (message: any) => {
      if (message.toolCall?.functionCalls) {
        await this.handleToolCalls(callSid, message.toolCall.functionCalls);
      }
    });

    // Handle errors
    geminiClient.on('error', (error: Error) => {
      console.error(`AudioBridge: Gemini error for ${callSid}:`, error);
      this.emit('error', callSid, error);
    });

    // Handle connection closed
    geminiClient.on('closed', (reason: string) => {
      console.log(`AudioBridge: Gemini connection closed for ${callSid}: ${reason}`);
      const activeCall = this.activeCalls.get(callSid);
      if (activeCall) {
        activeCall.isConnected = false;
      }
    });
  }

  /**
   * Forward audio from Twilio to Gemini
   */
  private async forwardAudioToGemini(callSid: string, audioData: { data: string; mimeType: string }): Promise<void> {
    const activeCall = this.activeCalls.get(callSid);
    
    if (!activeCall || !activeCall.isConnected) {
      return;
    }

    try {
      const startTime = Date.now();
      await activeCall.geminiClient.sendAudio(audioData);
      
      activeCall.audioChunkCount++;
      this.metricsCollector.recordLatency(callSid, Date.now() - startTime);
      this.emit('audioSent', callSid, 'toGemini');
    } catch (error) {
      console.error(`AudioBridge: Failed to send audio to Gemini for ${callSid}:`, error);
    }
  }

  /**
   * Forward audio from Gemini to Twilio
   */
  private forwardAudioToTwilio(callSid: string, geminiAudioData: string): void {
    const activeCall = this.activeCalls.get(callSid);
    
    if (!activeCall) {
      return;
    }

    try {
      this.twilioHandler.sendAudioToStream(callSid, geminiAudioData);
      this.emit('audioSent', callSid, 'toTwilio');
    } catch (error) {
      console.error(`AudioBridge: Failed to send audio to Twilio for ${callSid}:`, error);
    }
  }

  /**
   * Handle tool calls from Gemini
   */
  private async handleToolCalls(callSid: string, functionCalls: FunctionCall[]): Promise<void> {
    const activeCall = this.activeCalls.get(callSid);
    
    if (!activeCall || !activeCall.isConnected) {
      return;
    }

    console.log(`AudioBridge: Handling ${functionCalls.length} tool calls for ${callSid}`);
    
    // Record tool call metrics
    functionCalls.forEach(() => this.metricsCollector.recordToolCall(callSid));

    // Execute all function calls
    const responses = await this.toolExecutor.executeAll(functionCalls);

    // Send responses back to Gemini
    try {
      await activeCall.geminiClient.sendToolResponse(responses);
    } catch (error) {
      console.error(`AudioBridge: Failed to send tool responses for ${callSid}:`, error);
    }
  }

  /**
   * Reconnect Gemini session (for GoAway handling)
   */
  private async reconnectGemini(callSid: string): Promise<void> {
    const activeCall = this.activeCalls.get(callSid);
    
    if (!activeCall) {
      return;
    }

    console.log(`AudioBridge: Reconnecting Gemini for ${callSid}`);

    // Get current resumption handle
    const resumeHandle = activeCall.geminiClient.getResumptionHandle();

    // Disconnect current session
    await activeCall.geminiClient.disconnect();

    // Create new client and reconnect
    const newGeminiClient = new GeminiLiveClient();
    this.setupGeminiHandlers(callSid, activeCall.phoneNumber, newGeminiClient);

    try {
      await newGeminiClient.connect(resumeHandle);
      activeCall.geminiClient = newGeminiClient;
      activeCall.isConnected = true;
      console.log(`AudioBridge: Successfully reconnected Gemini for ${callSid}`);
    } catch (error) {
      console.error(`AudioBridge: Failed to reconnect Gemini for ${callSid}:`, error);
      this.emit('error', callSid, error as Error);
    }
  }

  /**
   * Handle call ended
   */
  private async handleCallEnded(callSid: string): Promise<void> {
    console.log(`AudioBridge: Call ended ${callSid}`);
    
    const activeCall = this.activeCalls.get(callSid);
    
    if (activeCall) {
      // Disconnect Gemini
      await activeCall.geminiClient.disconnect();
      
      // Remove from active calls
      this.activeCalls.delete(callSid);
    }

    // End metrics tracking
    this.metricsCollector.endCall(callSid);
    
    this.emit('callDisconnected', callSid);
  }

  /**
   * Update conversation stage for a call
   */
  async updateConversationStage(callSid: string, stage: ConversationStage): Promise<void> {
    const activeCall = this.activeCalls.get(callSid);
    
    if (activeCall) {
      await this.sessionManager.updateStage(activeCall.phoneNumber, stage);
      this.emit('stageChanged', callSid, stage);
    }
  }

  /**
   * Send a text message to Gemini for a call
   */
  async sendTextToGemini(callSid: string, text: string): Promise<void> {
    const activeCall = this.activeCalls.get(callSid);
    
    if (activeCall && activeCall.isConnected) {
      await activeCall.geminiClient.sendText(text);
    }
  }

  /**
   * Get active call count
   */
  getActiveCallCount(): number {
    return this.activeCalls.size;
  }

  /**
   * Get active call info
   */
  getActiveCallInfo(callSid: string): ActiveCall | undefined {
    return this.activeCalls.get(callSid);
  }

  /**
   * Disconnect all active calls
   */
  async disconnectAll(): Promise<void> {
    console.log(`AudioBridge: Disconnecting all ${this.activeCalls.size} active calls`);
    
    for (const [callSid, activeCall] of this.activeCalls) {
      await activeCall.geminiClient.disconnect();
      this.activeCalls.delete(callSid);
    }
    
    this.twilioHandler.closeAllStreams();
  }
}

export default AudioBridge;

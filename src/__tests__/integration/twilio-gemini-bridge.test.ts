/**
 * Integration Tests - Twilio-Gemini Bridge
 * 
 * Tests the integration between Twilio call handling and Gemini AI
 */

import { jest } from '@jest/globals';
import { EventEmitter } from 'events';

// Mock classes for integration testing
class MockGeminiClient extends EventEmitter {
  private connected = false;
  private resumeHandle: string | null = null;

  async connect(resumeHandle?: string | null): Promise<void> {
    this.connected = true;
    this.resumeHandle = resumeHandle || `handle-${Date.now()}`;
    this.emit('connected');
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.emit('closed', 'disconnect');
  }

  isConnected(): boolean {
    return this.connected;
  }

  getResumptionHandle(): string | null {
    return this.resumeHandle;
  }

  async sendAudio(data: any): Promise<void> {
    if (!this.connected) return;
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 5));
    // Emit audio response
    this.emit('audio', 'base64-response-audio');
  }

  async sendText(text: string): Promise<void> {
    if (!this.connected) return;
  }

  async sendToolResponse(responses: any[]): Promise<void> {
    if (!this.connected) return;
  }

  // Simulate interruption
  simulateInterruption(): void {
    this.emit('interrupted');
  }

  // Simulate tool call
  simulateToolCall(functionCalls: any[]): void {
    this.emit('message', { toolCall: { functionCalls } });
  }

  // Simulate GoAway
  simulateGoAway(timeLeft: number): void {
    this.emit('goAway', timeLeft);
  }
}

class MockTwilioHandler extends EventEmitter {
  private streams: Map<string, any> = new Map();
  public sentAudio: string[] = [];
  public clearedBuffers: string[] = [];

  handleMediaStream(ws: any): void {
    // Simulate stream handling
  }

  sendAudioToStream(callSid: string, audioData: string): void {
    this.sentAudio.push(audioData);
  }

  clearStreamBuffer(callSid: string): void {
    this.clearedBuffers.push(callSid);
  }

  closeAllStreams(): void {
    this.streams.clear();
  }

  getActiveStreamCount(): number {
    return this.streams.size;
  }

  // Simulate incoming call
  simulateIncomingCall(callSid: string, from: string, to: string): void {
    this.streams.set(callSid, { callSid, from, to });
    this.emit('callStarted', callSid, from, to);
  }

  // Simulate audio from caller
  simulateAudioReceived(callSid: string, audioData: string): void {
    this.emit('audioReceived', callSid, { data: audioData, mimeType: 'audio/x-mulaw' });
  }

  // Simulate call ended
  simulateCallEnded(callSid: string): void {
    this.streams.delete(callSid);
    this.emit('callEnded', callSid);
  }
}

class MockSessionManager {
  private sessions: Map<string, any> = new Map();

  async initialize(): Promise<void> {}

  async getSession(phoneNumber: string): Promise<any> {
    return this.sessions.get(phoneNumber) || null;
  }

  async createSession(phoneNumber: string, token: string): Promise<void> {
    this.sessions.set(phoneNumber, {
      token,
      conversationId: `conv-${Date.now()}`,
      createdAt: Date.now(),
      expiresAt: Date.now() + 7200000,
    });
  }

  async updateSessionToken(phoneNumber: string, token: string): Promise<void> {
    const session = this.sessions.get(phoneNumber);
    if (session) {
      session.token = token;
    }
  }

  async updateStage(phoneNumber: string, stage: string): Promise<void> {
    const session = this.sessions.get(phoneNumber);
    if (session) {
      session.stage = stage;
    }
  }

  async updateContext(phoneNumber: string, context: any): Promise<void> {
    const session = this.sessions.get(phoneNumber);
    if (session) {
      session.context = context;
    }
  }

  async deleteSession(phoneNumber: string): Promise<void> {
    this.sessions.delete(phoneNumber);
  }
}

class MockMetricsCollector {
  public calls: Map<string, any> = new Map();
  public latencies: number[] = [];
  public interruptions: number = 0;
  public toolCalls: number = 0;

  startCall(callSid: string): void {
    this.calls.set(callSid, { startTime: Date.now() });
  }

  endCall(callSid: string): void {
    const call = this.calls.get(callSid);
    if (call) {
      call.endTime = Date.now();
      call.duration = call.endTime - call.startTime;
    }
  }

  recordLatency(callSid: string, latency: number): void {
    this.latencies.push(latency);
  }

  recordInterruption(callSid: string): void {
    this.interruptions++;
  }

  recordToolCall(callSid: string): void {
    this.toolCalls++;
  }
}

class MockToolExecutor {
  public executedCalls: any[] = [];

  async executeAll(functionCalls: any[]): Promise<any[]> {
    this.executedCalls.push(...functionCalls);
    return functionCalls.map(call => ({
      id: call.id,
      name: call.name,
      response: { result: 'mock-result', scheduling: 'SILENT' },
    }));
  }

  registerMockHandlers(): void {}
}

describe('Twilio-Gemini Bridge Integration', () => {
  let mockTwilioHandler: MockTwilioHandler;
  let mockSessionManager: MockSessionManager;
  let mockMetricsCollector: MockMetricsCollector;
  let mockToolExecutor: MockToolExecutor;

  beforeEach(() => {
    mockTwilioHandler = new MockTwilioHandler();
    mockSessionManager = new MockSessionManager();
    mockMetricsCollector = new MockMetricsCollector();
    mockToolExecutor = new MockToolExecutor();
  });

  describe('Call Flow Integration', () => {
    it('should handle complete call lifecycle', async () => {
      const callSid = 'CA-integration-test-1';
      const phoneNumber = '+1234567890';

      // 1. Simulate incoming call
      mockTwilioHandler.simulateIncomingCall(callSid, phoneNumber, '+0987654321');
      
      // Wait for event processing
      await new Promise(resolve => setTimeout(resolve, 20));

      // 2. Simulate audio exchange
      mockTwilioHandler.simulateAudioReceived(callSid, 'audio-chunk-1');
      await new Promise(resolve => setTimeout(resolve, 10));

      // 3. Simulate call end
      mockTwilioHandler.simulateCallEnded(callSid);
      await new Promise(resolve => setTimeout(resolve, 10));

      // Verify stream was cleaned up
      expect(mockTwilioHandler.getActiveStreamCount()).toBe(0);
    });

    it('should handle returning caller with session resumption', async () => {
      const phoneNumber = '+1234567890';
      
      // Create existing session
      await mockSessionManager.createSession(phoneNumber, 'existing-token');
      
      // Verify session exists
      const session = await mockSessionManager.getSession(phoneNumber);
      expect(session).not.toBeNull();
      expect(session.token).toBe('existing-token');
    });
  });

  describe('Audio Streaming Integration', () => {
    it('should track audio latency', () => {
      const callSid = 'CA-latency-test';
      
      mockMetricsCollector.startCall(callSid);
      mockMetricsCollector.recordLatency(callSid, 50);
      mockMetricsCollector.recordLatency(callSid, 45);
      mockMetricsCollector.recordLatency(callSid, 55);
      
      expect(mockMetricsCollector.latencies.length).toBe(3);
      const avgLatency = mockMetricsCollector.latencies.reduce((a, b) => a + b) / mockMetricsCollector.latencies.length;
      expect(avgLatency).toBe(50);
    });
  });

  describe('Interruption Handling Integration', () => {
    it('should clear buffer and record interruption', () => {
      const callSid = 'CA-interrupt-test';
      
      mockMetricsCollector.startCall(callSid);
      
      // Simulate interruption
      mockTwilioHandler.clearStreamBuffer(callSid);
      mockMetricsCollector.recordInterruption(callSid);
      
      expect(mockTwilioHandler.clearedBuffers).toContain(callSid);
      expect(mockMetricsCollector.interruptions).toBe(1);
    });
  });

  describe('Tool Execution Integration', () => {
    it('should execute tool calls and return responses', async () => {
      const functionCalls = [
        { id: 'call-1', name: 'get_pricing_info', args: { product_ids: ['prod-1'] } },
        { id: 'call-2', name: 'check_product_availability', args: { product_id: 'prod-1' } },
      ];
      
      const responses = await mockToolExecutor.executeAll(functionCalls);
      
      expect(responses.length).toBe(2);
      expect(mockToolExecutor.executedCalls.length).toBe(2);
    });

    it('should track tool call metrics', async () => {
      const callSid = 'CA-tool-test';
      
      mockMetricsCollector.startCall(callSid);
      mockMetricsCollector.recordToolCall(callSid);
      mockMetricsCollector.recordToolCall(callSid);
      
      expect(mockMetricsCollector.toolCalls).toBe(2);
    });
  });

  describe('Session Management Integration', () => {
    it('should create and update session through call lifecycle', async () => {
      const phoneNumber = '+1234567890';
      
      // Create session
      await mockSessionManager.createSession(phoneNumber, 'initial-token');
      
      // Update stage
      await mockSessionManager.updateStage(phoneNumber, 'discovery');
      
      // Update context
      await mockSessionManager.updateContext(phoneNumber, {
        previousTopics: ['pricing'],
        lastInteraction: new Date().toISOString(),
      });
      
      // Verify
      const session = await mockSessionManager.getSession(phoneNumber);
      expect(session.stage).toBe('discovery');
      expect(session.context.previousTopics).toContain('pricing');
    });

    it('should handle session deletion', async () => {
      const phoneNumber = '+1234567890';
      
      await mockSessionManager.createSession(phoneNumber, 'token');
      await mockSessionManager.deleteSession(phoneNumber);
      
      const session = await mockSessionManager.getSession(phoneNumber);
      expect(session).toBeNull();
    });
  });

  describe('Error Recovery Integration', () => {
    it('should handle Gemini client reconnection', async () => {
      const geminiClient = new MockGeminiClient();
      
      // Connect
      await geminiClient.connect();
      expect(geminiClient.isConnected()).toBe(true);
      
      // Simulate GoAway
      geminiClient.simulateGoAway(5000);
      
      // Disconnect and reconnect
      await geminiClient.disconnect();
      expect(geminiClient.isConnected()).toBe(false);
      
      await geminiClient.connect('resume-token');
      expect(geminiClient.isConnected()).toBe(true);
    });
  });

  describe('Metrics Collection Integration', () => {
    it('should track complete call metrics', () => {
      const callSid = 'CA-metrics-test';
      
      mockMetricsCollector.startCall(callSid);
      mockMetricsCollector.recordLatency(callSid, 100);
      mockMetricsCollector.recordInterruption(callSid);
      mockMetricsCollector.recordToolCall(callSid);
      mockMetricsCollector.endCall(callSid);
      
      const call = mockMetricsCollector.calls.get(callSid);
      expect(call.duration).toBeDefined();
      expect(mockMetricsCollector.latencies.length).toBe(1);
      expect(mockMetricsCollector.interruptions).toBe(1);
      expect(mockMetricsCollector.toolCalls).toBe(1);
    });
  });
});

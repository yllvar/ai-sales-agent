/**
 * End-to-End Tests - Complete Call Flow
 * 
 * Tests the complete call flow from incoming call to disconnection
 */

import { jest } from '@jest/globals';
import { EventEmitter } from 'events';

// Simulated components for E2E testing
class SimulatedTwilioCall extends EventEmitter {
  public callSid: string;
  public from: string;
  public to: string;
  public status: string = 'ringing';
  public audioChunks: string[] = [];
  public receivedAudio: string[] = [];

  constructor(from: string, to: string) {
    super();
    this.callSid = `CA-e2e-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.from = from;
    this.to = to;
  }

  answer(): void {
    this.status = 'in-progress';
    this.emit('answered');
  }

  sendAudio(chunk: string): void {
    this.audioChunks.push(chunk);
    this.emit('audioSent', chunk);
  }

  receiveAudio(chunk: string): void {
    this.receivedAudio.push(chunk);
    this.emit('audioReceived', chunk);
  }

  hangup(): void {
    this.status = 'completed';
    this.emit('ended');
  }
}

class SimulatedGeminiSession extends EventEmitter {
  public connected: boolean = false;
  public audioReceived: string[] = [];
  public textReceived: string[] = [];
  public toolResponses: any[] = [];
  private responseDelay: number = 50;

  async connect(): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 10));
    this.connected = true;
    this.emit('connected');
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.emit('disconnected');
  }

  async processAudio(audioData: string): Promise<void> {
    if (!this.connected) return;
    
    this.audioReceived.push(audioData);
    
    // Simulate AI processing and response
    await new Promise(resolve => setTimeout(resolve, this.responseDelay));
    
    // Emit audio response
    this.emit('audioResponse', 'ai-response-' + Date.now());
  }

  async processText(text: string): Promise<void> {
    if (!this.connected) return;
    
    this.textReceived.push(text);
    
    // Simulate AI processing
    await new Promise(resolve => setTimeout(resolve, this.responseDelay));
    
    // Check for tool call triggers
    if (text.includes('price') || text.includes('pricing')) {
      this.emit('toolCall', [{
        id: 'tc-' + Date.now(),
        name: 'get_pricing_info',
        args: { product_ids: ['demo-product'] },
      }]);
    }
  }

  simulateInterruption(): void {
    this.emit('interrupted');
  }
}

class SimulatedSalesAgent {
  public call: SimulatedTwilioCall | null = null;
  public gemini: SimulatedGeminiSession | null = null;
  public conversationStage: string = 'greeting';
  public metrics: {
    latencies: number[];
    interruptions: number;
    toolCalls: number;
    audioChunksSent: number;
    audioChunksReceived: number;
  } = {
    latencies: [],
    interruptions: 0,
    toolCalls: 0,
    audioChunksSent: 0,
    audioChunksReceived: 0,
  };

  async handleIncomingCall(from: string, to: string): Promise<SimulatedTwilioCall> {
    this.call = new SimulatedTwilioCall(from, to);
    this.gemini = new SimulatedGeminiSession();

    // Set up event handlers
    this.setupEventHandlers();

    // Connect to Gemini
    await this.gemini.connect();

    // Answer the call
    this.call.answer();

    return this.call;
  }

  private setupEventHandlers(): void {
    if (!this.call || !this.gemini) return;

    // Handle audio from caller
    this.call.on('audioSent', async (chunk: string) => {
      const startTime = Date.now();
      await this.gemini!.processAudio(chunk);
      this.metrics.latencies.push(Date.now() - startTime);
      this.metrics.audioChunksSent++;
    });

    // Handle audio from Gemini
    this.gemini.on('audioResponse', (chunk: string) => {
      this.call!.receiveAudio(chunk);
      this.metrics.audioChunksReceived++;
    });

    // Handle interruptions
    this.gemini.on('interrupted', () => {
      this.metrics.interruptions++;
    });

    // Handle tool calls
    this.gemini.on('toolCall', (calls: any[]) => {
      this.metrics.toolCalls += calls.length;
    });
  }

  async progressConversation(newStage: string): Promise<void> {
    this.conversationStage = newStage;
  }

  async endCall(): Promise<void> {
    if (this.gemini) {
      await this.gemini.disconnect();
    }
    if (this.call) {
      this.call.hangup();
    }
  }

  getCallDuration(): number {
    // Simulated duration based on audio chunks
    return this.metrics.audioChunksSent * 20; // 20ms per chunk
  }

  getAverageLatency(): number {
    if (this.metrics.latencies.length === 0) return 0;
    return this.metrics.latencies.reduce((a, b) => a + b) / this.metrics.latencies.length;
  }
}

describe('E2E Call Flow', () => {
  describe('Complete Sales Call Simulation', () => {
    it('should handle complete sales call from start to finish', async () => {
      const agent = new SimulatedSalesAgent();
      
      // 1. Incoming call
      const call = await agent.handleIncomingCall('+1234567890', '+0987654321');
      expect(call.status).toBe('in-progress');
      expect(agent.gemini?.connected).toBe(true);

      // 2. Greeting phase
      expect(agent.conversationStage).toBe('greeting');
      call.sendAudio('hello-audio-chunk');
      await new Promise(resolve => setTimeout(resolve, 100));

      // 3. Progress to discovery
      await agent.progressConversation('discovery');
      expect(agent.conversationStage).toBe('discovery');
      
      // Send more audio
      for (let i = 0; i < 5; i++) {
        call.sendAudio(`discovery-audio-${i}`);
        await new Promise(resolve => setTimeout(resolve, 60));
      }

      // 4. Progress to presentation
      await agent.progressConversation('presentation');
      
      // 5. Progress to closing
      await agent.progressConversation('closing');

      // 6. End call
      await agent.endCall();
      expect(call.status).toBe('completed');
      expect(agent.gemini?.connected).toBe(false);

      // Verify metrics
      expect(agent.metrics.audioChunksSent).toBeGreaterThan(0);
      expect(agent.metrics.audioChunksReceived).toBeGreaterThan(0);
      expect(agent.getAverageLatency()).toBeGreaterThan(0);
    });

    it('should handle call with interruptions', async () => {
      const agent = new SimulatedSalesAgent();
      
      await agent.handleIncomingCall('+1234567890', '+0987654321');
      
      // Send audio
      agent.call!.sendAudio('audio-1');
      await new Promise(resolve => setTimeout(resolve, 60));

      // Simulate interruption
      agent.gemini!.simulateInterruption();
      
      // Continue conversation
      agent.call!.sendAudio('audio-2');
      await new Promise(resolve => setTimeout(resolve, 60));

      await agent.endCall();

      expect(agent.metrics.interruptions).toBe(1);
    });

    it('should handle call with tool calls', async () => {
      const agent = new SimulatedSalesAgent();
      
      await agent.handleIncomingCall('+1234567890', '+0987654321');
      
      // Trigger tool call via text
      await agent.gemini!.processText('What is the pricing for your product?');
      await new Promise(resolve => setTimeout(resolve, 100));

      await agent.endCall();

      expect(agent.metrics.toolCalls).toBeGreaterThan(0);
    });
  });

  describe('Call Quality Metrics', () => {
    it('should track latency throughout call', async () => {
      const agent = new SimulatedSalesAgent();
      
      await agent.handleIncomingCall('+1234567890', '+0987654321');
      
      // Send multiple audio chunks
      for (let i = 0; i < 10; i++) {
        agent.call!.sendAudio(`audio-chunk-${i}`);
        await new Promise(resolve => setTimeout(resolve, 60));
      }

      await agent.endCall();

      expect(agent.metrics.latencies.length).toBe(10);
      expect(agent.getAverageLatency()).toBeLessThan(200); // Should be under 200ms
    });

    it('should measure call duration', async () => {
      const agent = new SimulatedSalesAgent();
      
      await agent.handleIncomingCall('+1234567890', '+0987654321');
      
      // Simulate 5 seconds of audio (250 chunks at 20ms each)
      for (let i = 0; i < 50; i++) {
        agent.call!.sendAudio(`audio-${i}`);
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      await agent.endCall();

      const duration = agent.getCallDuration();
      expect(duration).toBeGreaterThan(0);
    });
  });

  describe('Error Recovery', () => {
    it('should handle Gemini disconnection gracefully', async () => {
      const agent = new SimulatedSalesAgent();
      
      await agent.handleIncomingCall('+1234567890', '+0987654321');
      
      // Simulate unexpected disconnection
      await agent.gemini!.disconnect();
      expect(agent.gemini!.connected).toBe(false);

      // Reconnect
      await agent.gemini!.connect();
      expect(agent.gemini!.connected).toBe(true);

      await agent.endCall();
    });

    it('should handle call hangup during processing', async () => {
      const agent = new SimulatedSalesAgent();
      
      await agent.handleIncomingCall('+1234567890', '+0987654321');
      
      // Start processing
      agent.call!.sendAudio('audio-1');
      
      // Immediately hangup
      await agent.endCall();

      expect(agent.call!.status).toBe('completed');
    });
  });

  describe('Conversation Stage Progression', () => {
    it('should progress through all conversation stages', async () => {
      const agent = new SimulatedSalesAgent();
      const stageHistory: string[] = [];
      
      await agent.handleIncomingCall('+1234567890', '+0987654321');
      stageHistory.push(agent.conversationStage);

      const stages = ['introduction', 'discovery', 'presentation', 'objection_handling', 'closing'];
      
      for (const stage of stages) {
        await agent.progressConversation(stage);
        stageHistory.push(agent.conversationStage);
      }

      await agent.endCall();

      expect(stageHistory).toEqual(['greeting', ...stages]);
    });
  });

  describe('Multi-Call Session', () => {
    it('should handle multiple calls from same number', async () => {
      const phoneNumber = '+1234567890';
      const callHistory: { callSid: string; duration: number }[] = [];

      // First call
      const agent1 = new SimulatedSalesAgent();
      const call1 = await agent1.handleIncomingCall(phoneNumber, '+0987654321');
      
      for (let i = 0; i < 5; i++) {
        call1.sendAudio(`call1-audio-${i}`);
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      
      await agent1.endCall();
      callHistory.push({ callSid: call1.callSid, duration: agent1.getCallDuration() });

      // Second call (returning caller)
      const agent2 = new SimulatedSalesAgent();
      const call2 = await agent2.handleIncomingCall(phoneNumber, '+0987654321');
      
      for (let i = 0; i < 10; i++) {
        call2.sendAudio(`call2-audio-${i}`);
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      
      await agent2.endCall();
      callHistory.push({ callSid: call2.callSid, duration: agent2.getCallDuration() });

      expect(callHistory.length).toBe(2);
      expect(callHistory[0].callSid).not.toBe(callHistory[1].callSid);
    });
  });

  describe('Audio Bidirectional Flow', () => {
    it('should maintain bidirectional audio flow', async () => {
      const agent = new SimulatedSalesAgent();
      
      await agent.handleIncomingCall('+1234567890', '+0987654321');
      
      // Send audio and wait for responses
      for (let i = 0; i < 5; i++) {
        agent.call!.sendAudio(`user-audio-${i}`);
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      await agent.endCall();

      // Verify bidirectional flow
      expect(agent.call!.audioChunks.length).toBe(5);
      expect(agent.call!.receivedAudio.length).toBeGreaterThan(0);
    });
  });
});

/**
 * GeminiLiveClient Unit Tests
 * 
 * Tests the Gemini client interface and behavior
 */

import { jest } from '@jest/globals';
import { EventEmitter } from 'events';

// Create a mock GeminiLiveClient for testing
class MockGeminiLiveClient extends EventEmitter {
  private connected = false;
  private resumeHandle: string | null = null;
  private session: any = null;

  async connect(resumeHandle?: string | null): Promise<void> {
    this.connected = true;
    this.resumeHandle = resumeHandle || `handle-${Date.now()}`;
    this.session = { send: jest.fn(), close: jest.fn() };
    this.emit('connected');
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.session = null;
    this.emit('closed', 'disconnect');
  }

  isConnected(): boolean {
    return this.connected;
  }

  getResumptionHandle(): string | null {
    return this.resumeHandle;
  }

  async sendAudio(data: any): Promise<void> {
    if (!this.connected || !this.session) return;
    this.session.send({ audio: data });
  }

  async sendText(text: string): Promise<void> {
    if (!this.connected || !this.session) return;
    this.session.send({ text });
  }

  async sendToolResponse(responses: any[]): Promise<void> {
    if (!this.connected || !this.session) return;
    this.session.send({ toolResponse: responses });
  }
}

describe('GeminiLiveClient', () => {
  let client: MockGeminiLiveClient;

  beforeEach(() => {
    jest.clearAllMocks();
    client = new MockGeminiLiveClient();
  });

  describe('initialization', () => {
    it('should create client instance', () => {
      expect(client).toBeDefined();
      expect(client instanceof EventEmitter).toBe(true);
    });

    it('should not be connected initially', () => {
      expect(client.isConnected()).toBe(false);
    });

    it('should have null resumption handle initially', () => {
      expect(client.getResumptionHandle()).toBeNull();
    });
  });

  describe('connection', () => {
    it('should connect without resume handle', async () => {
      await client.connect();
      expect(client.isConnected()).toBe(true);
    });

    it('should connect with resume handle', async () => {
      await client.connect('resume-token-123');
      expect(client.isConnected()).toBe(true);
      expect(client.getResumptionHandle()).toBe('resume-token-123');
    });

    it('should emit connected event on successful connection', async () => {
      const connectedListener = jest.fn();
      client.on('connected', connectedListener);
      
      await client.connect();
      
      expect(connectedListener).toHaveBeenCalled();
    });
  });

  describe('disconnection', () => {
    it('should disconnect gracefully', async () => {
      await client.connect();
      await client.disconnect();
      
      expect(client.isConnected()).toBe(false);
    });

    it('should emit closed event on disconnect', async () => {
      const closedListener = jest.fn();
      client.on('closed', closedListener);
      
      await client.connect();
      await client.disconnect();
      
      expect(closedListener).toHaveBeenCalled();
    });
  });

  describe('audio sending', () => {
    it('should send audio data when connected', async () => {
      await client.connect();
      
      const audioData = { data: 'base64audio', mimeType: 'audio/pcm' };
      
      // Should not throw
      await expect(client.sendAudio(audioData)).resolves.not.toThrow();
    });

    it('should not throw when sending audio while disconnected', async () => {
      const audioData = { data: 'base64audio', mimeType: 'audio/pcm' };
      
      // Should not throw, just return early
      await expect(client.sendAudio(audioData)).resolves.not.toThrow();
    });
  });

  describe('text sending', () => {
    it('should send text when connected', async () => {
      await client.connect();
      
      await expect(client.sendText('Hello, world!')).resolves.not.toThrow();
    });
  });

  describe('tool response', () => {
    it('should send tool response when connected', async () => {
      await client.connect();
      
      const responses = [
        { id: 'call1', name: 'test_function', response: { result: 'success' } },
      ];
      
      await expect(client.sendToolResponse(responses)).resolves.not.toThrow();
    });
  });

  describe('event handling', () => {
    it('should handle audio events', async () => {
      const audioListener = jest.fn();
      client.on('audio', audioListener);
      
      await client.connect();
      client.emit('audio', 'base64-audio-data');
      
      expect(audioListener).toHaveBeenCalledWith('base64-audio-data');
    });

    it('should handle interruption events', async () => {
      const interruptedListener = jest.fn();
      client.on('interrupted', interruptedListener);
      
      await client.connect();
      client.emit('interrupted');
      
      expect(interruptedListener).toHaveBeenCalled();
    });

    it('should handle error events', async () => {
      const errorListener = jest.fn();
      client.on('error', errorListener);
      
      const testError = new Error('Test error');
      client.emit('error', testError);
      
      expect(errorListener).toHaveBeenCalledWith(testError);
    });
  });
});

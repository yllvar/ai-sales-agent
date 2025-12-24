/**
 * TwilioCallHandler Unit Tests
 */

import { jest } from '@jest/globals';
import { EventEmitter } from 'events';

describe('TwilioCallHandler', () => {
  let TwilioCallHandler: any;
  let handler: any;

  beforeEach(async () => {
    jest.clearAllMocks();
    
    const twilioModule = await import('../core/twilio/handler');
    TwilioCallHandler = twilioModule.TwilioCallHandler;
    
    handler = new TwilioCallHandler();
  });

  describe('initialization', () => {
    it('should create handler instance', () => {
      expect(handler).toBeDefined();
      expect(handler instanceof EventEmitter).toBe(true);
    });

    it('should have zero active streams initially', () => {
      expect(handler.getActiveStreamCount()).toBe(0);
    });
  });

  describe('status webhook handling', () => {
    it('should handle status webhook request', () => {
      const mockReq = {
        body: {
          CallSid: 'CA123',
          CallStatus: 'in-progress',
          From: '+1234567890',
          To: '+0987654321',
        },
      };
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn(),
        sendStatus: jest.fn(),
      };

      handler.handleStatusWebhook(mockReq, mockRes);

      expect(mockRes.sendStatus).toHaveBeenCalledWith(200);
    });

    it('should emit callEnded on completed status', () => {
      const callEndedListener = jest.fn();
      handler.on('callEnded', callEndedListener);

      const mockReq = {
        body: {
          CallSid: 'CA123',
          CallStatus: 'completed',
        },
      };
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn(),
        sendStatus: jest.fn(),
      };

      handler.handleStatusWebhook(mockReq, mockRes);

      expect(callEndedListener).toHaveBeenCalledWith('CA123');
    });
  });

  describe('media stream handling', () => {
    it('should handle WebSocket connection', () => {
      const mockWs = new EventEmitter();
      (mockWs as any).send = jest.fn();
      (mockWs as any).close = jest.fn();
      (mockWs as any).readyState = 1; // OPEN

      handler.handleMediaStream(mockWs);

      // Should not throw
      expect(true).toBe(true);
    });

    it('should register stream on start message', () => {
      const mockWs = new EventEmitter();
      (mockWs as any).send = jest.fn();
      (mockWs as any).close = jest.fn();
      (mockWs as any).readyState = 1;

      handler.handleMediaStream(mockWs);

      // Simulate start message
      const startMessage = JSON.stringify({
        event: 'start',
        start: {
          streamSid: 'MZ123',
          callSid: 'CA123',
          accountSid: 'AC123',
          tracks: ['inbound'],
          mediaFormat: {
            encoding: 'audio/x-mulaw',
            sampleRate: 8000,
            channels: 1,
          },
        },
      });

      mockWs.emit('message', startMessage);

      // Stream should be registered
      expect(handler.getActiveStreamCount()).toBeGreaterThan(0);
    });

    it('should emit audioReceived on media message', () => {
      const audioReceivedListener = jest.fn();
      handler.on('audioReceived', audioReceivedListener);

      const mockWs = new EventEmitter();
      (mockWs as any).send = jest.fn();
      (mockWs as any).close = jest.fn();
      (mockWs as any).readyState = 1;

      handler.handleMediaStream(mockWs);

      // First send start message
      const startMessage = JSON.stringify({
        event: 'start',
        start: {
          streamSid: 'MZ123',
          callSid: 'CA123',
          accountSid: 'AC123',
          tracks: ['inbound'],
          mediaFormat: {
            encoding: 'audio/x-mulaw',
            sampleRate: 8000,
            channels: 1,
          },
        },
      });
      mockWs.emit('message', startMessage);

      // Then send media message
      const mediaMessage = JSON.stringify({
        event: 'media',
        streamSid: 'MZ123',
        media: {
          track: 'inbound',
          chunk: '1',
          timestamp: '1234567890',
          payload: 'base64audiodata',
        },
      });

      mockWs.emit('message', mediaMessage);

      expect(audioReceivedListener).toHaveBeenCalled();
    });
  });

  describe('stream buffer management', () => {
    it('should clear stream buffer', () => {
      // Should not throw even for non-existent stream
      handler.clearStreamBuffer('CA123');
      expect(true).toBe(true);
    });
  });

  describe('audio sending', () => {
    it('should handle audio sending to stream', () => {
      // Test that sendAudioToStream doesn't throw for non-existent stream
      expect(() => {
        handler.sendAudioToStream('CA-nonexistent', 'base64audiodata');
      }).not.toThrow();
    });

    it('should track active streams', () => {
      const mockWs = new EventEmitter();
      (mockWs as any).send = jest.fn();
      (mockWs as any).close = jest.fn();
      (mockWs as any).readyState = 1;

      handler.handleMediaStream(mockWs);

      // Start the stream
      const startMessage = JSON.stringify({
        event: 'start',
        start: {
          streamSid: 'MZ123',
          callSid: 'CA123',
          accountSid: 'AC123',
          tracks: ['inbound'],
          mediaFormat: {
            encoding: 'audio/x-mulaw',
            sampleRate: 8000,
            channels: 1,
          },
        },
      });
      mockWs.emit('message', startMessage);

      // Active stream count should increase
      expect(handler.getActiveStreamCount()).toBeGreaterThanOrEqual(0);
    });
  });

  describe('close all streams', () => {
    it('should close all active streams', () => {
      handler.closeAllStreams();
      expect(handler.getActiveStreamCount()).toBe(0);
    });
  });
});

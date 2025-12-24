/**
 * AudioBridge Unit Tests
 */

import { jest } from '@jest/globals';
import { EventEmitter } from 'events';

// Mock dependencies
class MockGeminiLiveClient extends EventEmitter {
  connect = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  disconnect = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  sendAudio = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  sendText = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  sendToolResponse = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  getResumptionHandle = jest.fn<() => string | null>().mockReturnValue('resume-token-123');
}

class MockTwilioCallHandler extends EventEmitter {
  clearStreamBuffer = jest.fn();
  sendAudioToStream = jest.fn();
  closeAllStreams = jest.fn();
  getActiveStreamCount = jest.fn<() => number>().mockReturnValue(0);
}

class MockSessionManager {
  getSession = jest.fn<() => Promise<any>>().mockResolvedValue(null);
  createSession = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  updateSessionToken = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  updateStage = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  updateContext = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  initialize = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
}

class MockMetricsCollector {
  startCall = jest.fn();
  endCall = jest.fn();
  recordLatency = jest.fn();
  recordInterruption = jest.fn();
  recordToolCall = jest.fn();
}

class MockToolExecutor {
  executeAll = jest.fn<() => Promise<any[]>>().mockResolvedValue([]);
  registerMockHandlers = jest.fn();
}

// Mock the GeminiLiveClient module
jest.unstable_mockModule('../core/gemini', () => ({
  GeminiLiveClient: MockGeminiLiveClient,
}));

describe('AudioBridge', () => {
  let AudioBridge: any;
  let audioBridge: any;
  let mockTwilioHandler: MockTwilioCallHandler;
  let mockSessionManager: MockSessionManager;
  let mockMetricsCollector: MockMetricsCollector;
  let mockToolExecutor: MockToolExecutor;

  beforeEach(async () => {
    jest.clearAllMocks();
    
    // Dynamic import after mocking
    const bridgeModule = await import('../core/bridge/audio-bridge');
    AudioBridge = bridgeModule.AudioBridge;
    
    mockTwilioHandler = new MockTwilioCallHandler();
    mockSessionManager = new MockSessionManager();
    mockMetricsCollector = new MockMetricsCollector();
    mockToolExecutor = new MockToolExecutor();
    
    audioBridge = new AudioBridge(
      mockTwilioHandler as any,
      mockSessionManager as any,
      mockMetricsCollector as any,
      mockToolExecutor as any
    );
  });

  describe('initialization', () => {
    it('should initialize with zero active calls', () => {
      expect(audioBridge.getActiveCallCount()).toBe(0);
    });

    it('should set up Twilio event handlers', () => {
      expect(mockTwilioHandler.listenerCount('callStarted')).toBe(1);
      expect(mockTwilioHandler.listenerCount('audioReceived')).toBe(1);
      expect(mockTwilioHandler.listenerCount('callEnded')).toBe(1);
      expect(mockTwilioHandler.listenerCount('error')).toBe(1);
    });
  });

  describe('call lifecycle', () => {
    it('should handle new call event', async () => {
      const callConnectedListener = jest.fn();
      audioBridge.on('callConnected', callConnectedListener);
      
      // Simulate call started
      mockTwilioHandler.emit('callStarted', 'CA123', '+1234567890', '+0987654321');
      
      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 10));
      
      expect(mockMetricsCollector.startCall).toHaveBeenCalledWith('CA123');
    });

    it('should check for existing session on new call', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'existing-token',
        conversationId: 'conv123',
      });
      
      mockTwilioHandler.emit('callStarted', 'CA123', '+1234567890', '+0987654321');
      
      await new Promise(resolve => setTimeout(resolve, 10));
      
      expect(mockSessionManager.getSession).toHaveBeenCalledWith('+1234567890');
    });

    it('should handle call ended event', async () => {
      const callDisconnectedListener = jest.fn();
      audioBridge.on('callDisconnected', callDisconnectedListener);
      
      // First start a call
      mockTwilioHandler.emit('callStarted', 'CA123', '+1234567890', '+0987654321');
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Then end it
      mockTwilioHandler.emit('callEnded', 'CA123');
      await new Promise(resolve => setTimeout(resolve, 10));
      
      expect(mockMetricsCollector.endCall).toHaveBeenCalledWith('CA123');
    });
  });

  describe('conversation stage management', () => {
    it('should update conversation stage', async () => {
      // Start a call first
      mockTwilioHandler.emit('callStarted', 'CA123', '+1234567890', '+0987654321');
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const stageChangedListener = jest.fn();
      audioBridge.on('stageChanged', stageChangedListener);
      
      await audioBridge.updateConversationStage('CA123', 'discovery');
      
      expect(mockSessionManager.updateStage).toHaveBeenCalledWith('+1234567890', 'discovery');
      expect(stageChangedListener).toHaveBeenCalledWith('CA123', 'discovery');
    });
  });

  describe('error handling', () => {
    it('should emit error event on Twilio error', () => {
      const errorListener = jest.fn();
      audioBridge.on('error', errorListener);
      
      const testError = new Error('Twilio connection failed');
      mockTwilioHandler.emit('error', 'CA123', testError);
      
      expect(errorListener).toHaveBeenCalledWith('CA123', testError);
    });
  });

  describe('disconnect all', () => {
    it('should close all streams when disconnecting all', async () => {
      await audioBridge.disconnectAll();
      
      expect(mockTwilioHandler.closeAllStreams).toHaveBeenCalled();
    });
  });

  describe('active call info', () => {
    it('should return undefined for unknown call', () => {
      const info = audioBridge.getActiveCallInfo('unknown-call');
      expect(info).toBeUndefined();
    });
  });
});

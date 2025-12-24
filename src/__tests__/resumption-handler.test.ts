/**
 * Resumption Handler Tests
 */

import { jest } from '@jest/globals';
import { ResumptionHandler } from '../core/session/resumption-handler';
import { SessionManager } from '../core/session/manager';

// Mock SessionManager
const mockSessionManager = {
  getSession: jest.fn<() => Promise<any>>(),
  createSession: jest.fn<() => Promise<void>>(),
  updateSessionToken: jest.fn<() => Promise<void>>(),
  updateContext: jest.fn<() => Promise<void>>(),
  deleteSession: jest.fn<() => Promise<void>>(),
  initialize: jest.fn<() => Promise<void>>(),
  updateStage: jest.fn<() => Promise<void>>(),
};

describe('ResumptionHandler', () => {
  let resumptionHandler: ResumptionHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    resumptionHandler = new ResumptionHandler(mockSessionManager as unknown as SessionManager);
  });

  afterEach(() => {
    resumptionHandler.stopCleanup();
  });

  describe('token storage', () => {
    it('should create new token for new caller', async () => {
      mockSessionManager.getSession.mockResolvedValue(null);
      
      await resumptionHandler.storeToken('+1234567890', 'token123', 'CA123');
      
      expect(mockSessionManager.createSession).toHaveBeenCalledWith('+1234567890', 'token123');
    });

    it('should update token for existing caller', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'oldToken',
        conversationId: 'conv123',
      });
      
      await resumptionHandler.storeToken('+1234567890', 'newToken', 'CA123');
      
      expect(mockSessionManager.updateSessionToken).toHaveBeenCalledWith('+1234567890', 'newToken');
    });

    it('should emit tokenCreated event for new token', async () => {
      mockSessionManager.getSession.mockResolvedValue(null);
      const listener = jest.fn();
      resumptionHandler.on('tokenCreated', listener);
      
      await resumptionHandler.storeToken('+1234567890', 'token123', 'CA123');
      
      expect(listener).toHaveBeenCalledWith('+1234567890', 'token123');
    });

    it('should emit tokenUpdated event for updated token', async () => {
      mockSessionManager.getSession.mockResolvedValue({ token: 'oldToken' });
      const listener = jest.fn();
      resumptionHandler.on('tokenUpdated', listener);
      
      await resumptionHandler.storeToken('+1234567890', 'newToken', 'CA123');
      
      expect(listener).toHaveBeenCalledWith('+1234567890', 'newToken');
    });
  });

  describe('token retrieval', () => {
    it('should return null for unknown caller', async () => {
      mockSessionManager.getSession.mockResolvedValue(null);
      
      const token = await resumptionHandler.getToken('+1234567890');
      
      expect(token).toBeNull();
    });

    it('should return token for known caller', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'validToken',
        expiresAt: Date.now() + 3600000,
      });
      
      const token = await resumptionHandler.getToken('+1234567890');
      
      expect(token).toBe('validToken');
    });

    it('should return null and delete expired token', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'expiredToken',
        expiresAt: Date.now() - 1000, // Expired
      });
      
      const token = await resumptionHandler.getToken('+1234567890');
      
      expect(token).toBeNull();
      expect(mockSessionManager.deleteSession).toHaveBeenCalledWith('+1234567890');
    });

    it('should emit tokenExpired event for expired token', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'expiredToken',
        expiresAt: Date.now() - 1000,
      });
      const listener = jest.fn();
      resumptionHandler.on('tokenExpired', listener);
      
      await resumptionHandler.getToken('+1234567890');
      
      expect(listener).toHaveBeenCalledWith('+1234567890');
    });
  });

  describe('token validation', () => {
    it('should return true for valid token', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'validToken',
        expiresAt: Date.now() + 3600000,
      });
      
      const hasToken = await resumptionHandler.hasValidToken('+1234567890');
      
      expect(hasToken).toBe(true);
    });

    it('should return false for no token', async () => {
      mockSessionManager.getSession.mockResolvedValue(null);
      
      const hasToken = await resumptionHandler.hasValidToken('+1234567890');
      
      expect(hasToken).toBe(false);
    });
  });

  describe('session resumption recording', () => {
    it('should record resumption with updated context', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'token123',
        context: { resumptionCount: 1 },
      });
      
      await resumptionHandler.recordResumption('+1234567890', 'CA123');
      
      expect(mockSessionManager.updateContext).toHaveBeenCalled();
      const updateCall = mockSessionManager.updateContext.mock.calls[0] as unknown[];
      expect(updateCall[1]).toHaveProperty('resumptionCount', 2);
    });

    it('should emit sessionResumed event', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'token123',
        context: {},
      });
      const listener = jest.fn();
      resumptionHandler.on('sessionResumed', listener);
      
      await resumptionHandler.recordResumption('+1234567890', 'CA123');
      
      expect(listener).toHaveBeenCalledWith('+1234567890', 'CA123');
    });
  });

  describe('token invalidation', () => {
    it('should delete session when invalidating token', async () => {
      await resumptionHandler.invalidateToken('+1234567890');
      
      expect(mockSessionManager.deleteSession).toHaveBeenCalledWith('+1234567890');
    });
  });

  describe('caller context', () => {
    it('should return isReturning false for new caller', async () => {
      mockSessionManager.getSession.mockResolvedValue(null);
      
      const context = await resumptionHandler.getCallerContext('+1234567890');
      
      expect(context.isReturning).toBe(false);
    });

    it('should return full context for returning caller', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'token123',
        context: {
          previousTopics: ['pricing', 'features'],
          lastInteraction: '2025-01-01T00:00:00Z',
          conversationStage: 'discovery',
          resumptionCount: 2,
        },
      });
      
      const context = await resumptionHandler.getCallerContext('+1234567890');
      
      expect(context.isReturning).toBe(true);
      expect(context.previousTopics).toEqual(['pricing', 'features']);
      expect(context.conversationStage).toBe('discovery');
      expect(context.resumptionCount).toBe(2);
    });
  });

  describe('caller context updates', () => {
    it('should update context with new topics', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'token123',
        context: {
          previousTopics: ['pricing'],
        },
      });
      
      await resumptionHandler.updateCallerContext('+1234567890', ['features', 'support'], 'presentation');
      
      expect(mockSessionManager.updateContext).toHaveBeenCalled();
      const updateCall = mockSessionManager.updateContext.mock.calls[0] as unknown[];
      expect(updateCall[1]).toHaveProperty('previousTopics');
      expect((updateCall[1] as any).previousTopics).toContain('pricing');
      expect((updateCall[1] as any).previousTopics).toContain('features');
    });

    it('should limit topics to last 10', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'token123',
        context: {
          previousTopics: ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'],
        },
      });
      
      await resumptionHandler.updateCallerContext('+1234567890', ['t9', 't10', 't11', 't12'], 'closing');
      
      const updateCall = mockSessionManager.updateContext.mock.calls[0] as unknown[];
      expect((updateCall[1] as any).previousTopics.length).toBeLessThanOrEqual(10);
    });
  });

  describe('return caller instruction', () => {
    it('should return null for new caller', async () => {
      mockSessionManager.getSession.mockResolvedValue(null);
      
      const instruction = await resumptionHandler.prepareReturnCallerInstruction('+1234567890');
      
      expect(instruction).toBeNull();
    });

    it('should return instruction for returning caller', async () => {
      mockSessionManager.getSession.mockResolvedValue({
        token: 'token123',
        context: {
          previousTopics: ['pricing'],
          lastInteraction: '2025-01-01',
          conversationStage: 'discovery',
        },
      });
      
      const instruction = await resumptionHandler.prepareReturnCallerInstruction('+1234567890');
      
      expect(instruction).toContain('returning caller');
      expect(instruction).toContain('pricing');
    });
  });

  describe('cleanup management', () => {
    it('should start cleanup interval', () => {
      resumptionHandler.startCleanup(1000);
      // Just verify it doesn't throw
      expect(true).toBe(true);
    });

    it('should stop cleanup interval', () => {
      resumptionHandler.startCleanup(1000);
      resumptionHandler.stopCleanup();
      // Just verify it doesn't throw
      expect(true).toBe(true);
    });
  });
});

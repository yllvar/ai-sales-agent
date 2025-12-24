/**
 * Session Manager Unit Tests
 */

import { jest } from '@jest/globals';
import { SessionManager } from '../core/session/manager';

// Mock Redis client
const mockRedis = {
  setex: jest.fn<() => Promise<string>>().mockResolvedValue('OK'),
  get: jest.fn<() => Promise<string | null>>().mockResolvedValue(null),
  del: jest.fn<() => Promise<number>>().mockResolvedValue(1),
};

describe('SessionManager', () => {
  let sessionManager: SessionManager;

  beforeEach(() => {
    sessionManager = new SessionManager();
    jest.clearAllMocks();
  });

  describe('without Redis', () => {
    it('should create a session in memory', async () => {
      const conversationId = '+1234567890';
      const token = 'test-token-123';
      
      const session = await sessionManager.createSession(conversationId, token);
      
      expect(session).toBeDefined();
      expect(session.conversationId).toBe(conversationId);
      expect(session.token).toBe(token);
      expect(session.context?.conversationStage).toBe('introduction');
    });

    it('should retrieve a session from memory', async () => {
      const conversationId = '+1234567890';
      const token = 'test-token-123';
      
      await sessionManager.createSession(conversationId, token);
      const retrieved = await sessionManager.getSession(conversationId);
      
      expect(retrieved).toBeDefined();
      expect(retrieved?.token).toBe(token);
    });

    it('should return null for non-existent session', async () => {
      const session = await sessionManager.getSession('non-existent');
      expect(session).toBeNull();
    });

    it('should update session token', async () => {
      const conversationId = '+1234567890';
      await sessionManager.createSession(conversationId, 'old-token');
      
      await sessionManager.updateSessionToken(conversationId, 'new-token');
      
      const session = await sessionManager.getSession(conversationId);
      expect(session?.token).toBe('new-token');
    });

    it('should update conversation stage', async () => {
      const conversationId = '+1234567890';
      await sessionManager.createSession(conversationId, 'token');
      
      await sessionManager.updateStage(conversationId, 'objection_handling');
      
      const session = await sessionManager.getSession(conversationId);
      expect(session?.context?.conversationStage).toBe('objection_handling');
    });

    it('should delete a session', async () => {
      const conversationId = '+1234567890';
      await sessionManager.createSession(conversationId, 'token');
      
      await sessionManager.deleteSession(conversationId);
      
      const session = await sessionManager.getSession(conversationId);
      expect(session).toBeNull();
    });

    it('should check if session can be resumed', async () => {
      const conversationId = '+1234567890';
      await sessionManager.createSession(conversationId, 'token');
      
      const canResume = await sessionManager.canResume(conversationId);
      expect(canResume).toBe(true);
      
      const canResumeNonExistent = await sessionManager.canResume('non-existent');
      expect(canResumeNonExistent).toBe(false);
    });

    it('should get resumption token', async () => {
      const conversationId = '+1234567890';
      const token = 'test-token';
      await sessionManager.createSession(conversationId, token);
      
      const resumptionToken = await sessionManager.getResumptionToken(conversationId);
      expect(resumptionToken).toBe(token);
    });

    it('should track active session count', async () => {
      expect(sessionManager.getActiveSessionCount()).toBe(0);
      
      await sessionManager.createSession('+1111111111', 'token1');
      await sessionManager.createSession('+2222222222', 'token2');
      
      expect(sessionManager.getActiveSessionCount()).toBe(2);
      
      await sessionManager.deleteSession('+1111111111');
      
      expect(sessionManager.getActiveSessionCount()).toBe(1);
    });
  });

  describe('with Redis', () => {
    beforeEach(async () => {
      await sessionManager.initialize(mockRedis);
    });

    it('should store session in Redis', async () => {
      const conversationId = '+1234567890';
      const token = 'test-token';
      
      await sessionManager.createSession(conversationId, token);
      
      expect(mockRedis.setex).toHaveBeenCalled();
      const calls = mockRedis.setex.mock.calls as unknown[][];
      const [key, ttl, data] = calls[0] as [string, number, string];
      expect(key).toBe(`session:${conversationId}`);
      expect(ttl).toBe(7200); // 2 hours
      
      const parsedData = JSON.parse(data);
      expect(parsedData.token).toBe(token);
    });

    it('should retrieve session from Redis when not in memory', async () => {
      const conversationId = '+1234567890';
      const sessionData = {
        token: 'redis-token',
        conversationId,
        createdAt: Date.now(),
        expiresAt: Date.now() + 7200000,
        context: { conversationStage: 'discovery' },
      };
      
      mockRedis.get.mockResolvedValueOnce(JSON.stringify(sessionData));
      
      const session = await sessionManager.getSession(conversationId);
      
      expect(mockRedis.get).toHaveBeenCalledWith(`session:${conversationId}`);
      expect(session?.token).toBe('redis-token');
    });

    it('should delete expired sessions from Redis', async () => {
      const conversationId = '+1234567890';
      const expiredSession = {
        token: 'expired-token',
        conversationId,
        createdAt: Date.now() - 10000000,
        expiresAt: Date.now() - 1000, // Already expired
        context: { conversationStage: 'introduction' },
      };
      
      mockRedis.get.mockResolvedValueOnce(JSON.stringify(expiredSession));
      
      const session = await sessionManager.getSession(conversationId);
      
      expect(session).toBeNull();
      expect(mockRedis.del).toHaveBeenCalledWith(`session:${conversationId}`);
    });
  });

  describe('context updates', () => {
    it('should update partial context', async () => {
      const conversationId = '+1234567890';
      await sessionManager.createSession(conversationId, 'token');
      
      await sessionManager.updateContext(conversationId, {
        leadId: 'lead-123',
        leadName: 'John Doe',
      });
      
      const session = await sessionManager.getSession(conversationId);
      expect(session?.context?.leadId).toBe('lead-123');
      expect(session?.context?.leadName).toBe('John Doe');
      expect(session?.context?.conversationStage).toBe('introduction'); // Preserved
    });
  });
});

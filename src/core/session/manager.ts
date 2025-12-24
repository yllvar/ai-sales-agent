/**
 * Voice AI Sales Agent - Session Manager
 * 
 * Manages conversation sessions with Redis persistence
 */

import { EventEmitter } from 'events';
import { SessionData, ConversationContext, ConversationStage } from '../../types';
import { config } from '../../config';

export interface SessionManagerEvents {
  sessionCreated: (conversationId: string) => void;
  sessionResumed: (conversationId: string) => void;
  sessionExpired: (conversationId: string) => void;
  sessionUpdated: (conversationId: string) => void;
}

export class SessionManager extends EventEmitter {
  private redis: any = null;
  private sessions: Map<string, SessionData> = new Map();

  constructor() {
    super();
  }

  /**
   * Initialize Redis connection
   */
  async initialize(redisClient: any): Promise<void> {
    this.redis = redisClient;
    console.log('SessionManager: Initialized with Redis');
  }

  /**
   * Create a new session
   */
  async createSession(conversationId: string, token: string): Promise<SessionData> {
    const now = Date.now();
    const sessionData: SessionData = {
      token,
      conversationId,
      createdAt: now,
      expiresAt: now + (config.redis.sessionTtlSeconds * 1000),
      context: {
        conversationStage: 'introduction',
      },
    };

    // Store in Redis
    if (this.redis) {
      const key = `session:${conversationId}`;
      await this.redis.setex(
        key,
        config.redis.sessionTtlSeconds,
        JSON.stringify(sessionData)
      );
    }

    // Store in memory cache
    this.sessions.set(conversationId, sessionData);

    this.emit('sessionCreated', conversationId);
    console.log(`SessionManager: Created session for ${conversationId}`);

    return sessionData;
  }

  /**
   * Get session data
   */
  async getSession(conversationId: string): Promise<SessionData | null> {
    // Check memory cache first
    const cached = this.sessions.get(conversationId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached;
    }

    // Check Redis
    if (this.redis) {
      const key = `session:${conversationId}`;
      const data = await this.redis.get(key);
      
      if (data) {
        const sessionData: SessionData = JSON.parse(data);
        
        // Validate expiration
        if (sessionData.expiresAt > Date.now()) {
          // Update memory cache
          this.sessions.set(conversationId, sessionData);
          return sessionData;
        } else {
          // Clean up expired session
          await this.redis.del(key);
          this.sessions.delete(conversationId);
          this.emit('sessionExpired', conversationId);
        }
      }
    }

    return null;
  }

  /**
   * Update session token (for resumption)
   */
  async updateSessionToken(conversationId: string, newToken: string): Promise<void> {
    const session = await this.getSession(conversationId);
    
    if (session) {
      session.token = newToken;
      session.expiresAt = Date.now() + (config.redis.sessionTtlSeconds * 1000);

      // Update Redis
      if (this.redis) {
        const key = `session:${conversationId}`;
        await this.redis.setex(
          key,
          config.redis.sessionTtlSeconds,
          JSON.stringify(session)
        );
      }

      // Update memory cache
      this.sessions.set(conversationId, session);

      this.emit('sessionUpdated', conversationId);
      console.log(`SessionManager: Updated token for ${conversationId}`);
    }
  }

  /**
   * Update conversation context
   */
  async updateContext(
    conversationId: string,
    context: Partial<ConversationContext>
  ): Promise<void> {
    const session = await this.getSession(conversationId);
    
    if (session) {
      session.context = {
        ...session.context,
        ...context,
      } as ConversationContext;

      // Update Redis
      if (this.redis) {
        const key = `session:${conversationId}`;
        const ttl = Math.floor((session.expiresAt - Date.now()) / 1000);
        if (ttl > 0) {
          await this.redis.setex(key, ttl, JSON.stringify(session));
        }
      }

      // Update memory cache
      this.sessions.set(conversationId, session);

      this.emit('sessionUpdated', conversationId);
    }
  }

  /**
   * Update conversation stage
   */
  async updateStage(conversationId: string, stage: ConversationStage): Promise<void> {
    await this.updateContext(conversationId, { conversationStage: stage });
    console.log(`SessionManager: Updated stage for ${conversationId} to ${stage}`);
  }

  /**
   * Get resumption token for a conversation
   */
  async getResumptionToken(conversationId: string): Promise<string | null> {
    const session = await this.getSession(conversationId);
    return session?.token || null;
  }

  /**
   * Check if session can be resumed
   */
  async canResume(conversationId: string): Promise<boolean> {
    const session = await this.getSession(conversationId);
    return session !== null && session.expiresAt > Date.now();
  }

  /**
   * Delete session
   */
  async deleteSession(conversationId: string): Promise<void> {
    // Delete from Redis
    if (this.redis) {
      const key = `session:${conversationId}`;
      await this.redis.del(key);
    }

    // Delete from memory cache
    this.sessions.delete(conversationId);

    console.log(`SessionManager: Deleted session for ${conversationId}`);
  }

  /**
   * Clean up expired sessions from memory cache
   */
  cleanupExpiredSessions(): void {
    const now = Date.now();
    for (const [conversationId, session] of this.sessions.entries()) {
      if (session.expiresAt <= now) {
        this.sessions.delete(conversationId);
        this.emit('sessionExpired', conversationId);
      }
    }
  }

  /**
   * Get active session count
   */
  getActiveSessionCount(): number {
    this.cleanupExpiredSessions();
    return this.sessions.size;
  }

  /**
   * Start periodic cleanup
   */
  startCleanupInterval(intervalMs: number = 60000): NodeJS.Timeout {
    return setInterval(() => {
      this.cleanupExpiredSessions();
    }, intervalMs);
  }
}

export default SessionManager;

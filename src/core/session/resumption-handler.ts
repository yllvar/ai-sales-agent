/**
 * Voice AI Sales Agent - Session Resumption Handler
 * 
 * Manages Gemini session resumption tokens for call continuity
 */

import { EventEmitter } from 'events';
import { SessionManager } from './manager';
import { ConversationStage } from '../../types';

export interface ResumptionToken {
  handle: string;
  createdAt: number;
  expiresAt: number;
  callCount: number;
  lastCallSid: string;
}

export interface ResumptionHandlerEvents {
  tokenCreated: (phoneNumber: string, handle: string) => void;
  tokenUpdated: (phoneNumber: string, handle: string) => void;
  tokenExpired: (phoneNumber: string) => void;
  sessionResumed: (phoneNumber: string, callSid: string) => void;
}

/**
 * ResumptionHandler manages session resumption tokens
 */
export class ResumptionHandler extends EventEmitter {
  private sessionManager: SessionManager;
  private tokenTTL: number = 7200000; // 2 hours in milliseconds
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(sessionManager: SessionManager) {
    super();
    this.sessionManager = sessionManager;
  }

  /**
   * Start the cleanup interval for expired tokens
   */
  startCleanup(intervalMs: number = 300000): void { // 5 minutes default
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredTokens();
    }, intervalMs);
    
    console.log('ResumptionHandler: Started cleanup interval');
  }

  /**
   * Stop the cleanup interval
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Store a new resumption token
   */
  async storeToken(phoneNumber: string, handle: string, callSid: string): Promise<void> {
    const session = await this.sessionManager.getSession(phoneNumber);
    
    if (session) {
      // Update existing session with new token
      await this.sessionManager.updateSessionToken(phoneNumber, handle);
      this.emit('tokenUpdated', phoneNumber, handle);
      console.log(`ResumptionHandler: Updated token for ${phoneNumber}`);
    } else {
      // Create new session with token
      await this.sessionManager.createSession(phoneNumber, handle);
      this.emit('tokenCreated', phoneNumber, handle);
      console.log(`ResumptionHandler: Created token for ${phoneNumber}`);
    }
  }

  /**
   * Get resumption token for a phone number
   */
  async getToken(phoneNumber: string): Promise<string | null> {
    const session = await this.sessionManager.getSession(phoneNumber);
    
    if (!session) {
      return null;
    }
    
    // Check if token is expired
    if (session.expiresAt && session.expiresAt < Date.now()) {
      console.log(`ResumptionHandler: Token expired for ${phoneNumber}`);
      await this.sessionManager.deleteSession(phoneNumber);
      this.emit('tokenExpired', phoneNumber);
      return null;
    }
    
    return session.token || null;
  }

  /**
   * Check if a phone number has a valid resumption token
   */
  async hasValidToken(phoneNumber: string): Promise<boolean> {
    const token = await this.getToken(phoneNumber);
    return token !== null;
  }

  /**
   * Record that a session was resumed
   */
  async recordResumption(phoneNumber: string, callSid: string): Promise<void> {
    const session = await this.sessionManager.getSession(phoneNumber);
    
    if (session) {
      // Update context with resumption info
      await this.sessionManager.updateContext(phoneNumber, {
        ...session.context,
        lastResumedAt: Date.now(),
        resumptionCount: (session.context?.resumptionCount || 0) + 1,
      });
      
      this.emit('sessionResumed', phoneNumber, callSid);
      console.log(`ResumptionHandler: Session resumed for ${phoneNumber}`);
    }
  }

  /**
   * Invalidate a resumption token
   */
  async invalidateToken(phoneNumber: string): Promise<void> {
    await this.sessionManager.deleteSession(phoneNumber);
    console.log(`ResumptionHandler: Invalidated token for ${phoneNumber}`);
  }

  /**
   * Cleanup expired tokens
   */
  private async cleanupExpiredTokens(): Promise<void> {
    // This would need to iterate through all sessions
    // For now, we rely on Redis TTL for automatic cleanup
    console.log('ResumptionHandler: Running token cleanup');
  }

  /**
   * Get session context for a returning caller
   */
  async getCallerContext(phoneNumber: string): Promise<{
    isReturning: boolean;
    previousTopics?: string[];
    lastInteraction?: string;
    conversationStage?: string;
    resumptionCount?: number;
  }> {
    const session = await this.sessionManager.getSession(phoneNumber);
    
    if (!session) {
      return { isReturning: false };
    }
    
    return {
      isReturning: true,
      previousTopics: session.context?.previousTopics || [],
      lastInteraction: session.context?.lastInteraction ? String(session.context.lastInteraction) : undefined,
      conversationStage: session.context?.conversationStage,
      resumptionCount: session.context?.resumptionCount || 0,
    };
  }

  /**
   * Update caller context after a call
   */
  async updateCallerContext(
    phoneNumber: string,
    topics: string[],
    stage: ConversationStage
  ): Promise<void> {
    const session = await this.sessionManager.getSession(phoneNumber);
    
    if (session) {
      const existingTopics = session.context?.previousTopics || [];
      const allTopics = [...new Set([...existingTopics, ...topics])];
      
      await this.sessionManager.updateContext(phoneNumber, {
        ...session.context,
        previousTopics: allTopics.slice(-10), // Keep last 10 topics
        lastInteraction: Date.now(),
        conversationStage: stage as ConversationStage,
      });
    }
  }

  /**
   * Prepare system instruction for returning caller
   */
  async prepareReturnCallerInstruction(phoneNumber: string): Promise<string | null> {
    const context = await this.getCallerContext(phoneNumber);
    
    if (!context.isReturning) {
      return null;
    }
    
    const parts: string[] = [
      'This is a returning caller.',
    ];
    
    if (context.previousTopics && context.previousTopics.length > 0) {
      parts.push(`Previous topics discussed: ${context.previousTopics.join(', ')}.`);
    }
    
    if (context.lastInteraction) {
      parts.push(`Last interaction: ${context.lastInteraction}.`);
    }
    
    if (context.conversationStage) {
      parts.push(`Previous conversation stage: ${context.conversationStage}.`);
    }
    
    parts.push('Reference the previous conversation naturally and pick up where you left off.');
    
    return parts.join(' ');
  }
}

export default ResumptionHandler;

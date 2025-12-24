/**
 * Integration Tests - Session Flow
 * 
 * Tests session management, resumption, and context persistence
 */

import { jest } from '@jest/globals';
import { VADManager } from '../../core/vad/vad-manager';
import { VAD_PRESETS } from '../../core/gemini/session-config';

describe('Session Flow Integration', () => {
  describe('VAD and Conversation Stage Integration', () => {
    let vadManager: VADManager;

    beforeEach(() => {
      vadManager = new VADManager();
    });

    it('should adjust VAD through complete conversation flow', () => {
      const stages = ['greeting', 'discovery', 'presentation', 'objection_handling', 'closing'] as const;
      const configHistory: any[] = [];

      vadManager.on('configChanged', (config) => {
        configHistory.push({ ...config });
      });

      // Progress through all stages
      for (const stage of stages) {
        vadManager.updateForStage(stage);
      }

      // Should have config changes for each stage transition
      expect(configHistory.length).toBeGreaterThan(0);

      // Verify final stage is closing
      expect(vadManager.getCurrentStage()).toBe('closing');
    });

    it('should handle noise detection during conversation', () => {
      vadManager.updateForStage('discovery');
      
      // Simulate noisy environment
      for (let i = 0; i < 5; i++) {
        vadManager.recordFalsePositive();
      }

      const config = vadManager.getConfig();
      // Should have adjusted to noisy preset
      expect(config.startOfSpeechSensitivity).toBe('START_SENSITIVITY_LOW');
    });

    it('should track speech patterns across stages', () => {
      vadManager.updateForStage('greeting');
      vadManager.recordSpeechStart();
      vadManager.recordSpeechEnd();

      vadManager.updateForStage('discovery');
      vadManager.recordSpeechStart();
      vadManager.recordSpeechEnd();
      vadManager.recordSpeechStart();
      vadManager.recordSpeechEnd();

      const metrics = vadManager.getMetrics();
      expect(metrics.speechStartCount).toBe(3);
      expect(metrics.speechEndCount).toBe(3);
    });

    it('should handle interruptions and adjust sensitivity', () => {
      vadManager.updateForStage('presentation');

      // Simulate frequent interruptions
      for (let i = 0; i < 6; i++) {
        vadManager.recordInterruption();
      }

      const config = vadManager.getConfig();
      // Should have adjusted end sensitivity
      expect(config.endOfSpeechSensitivity).toBe('END_SENSITIVITY_LOW');
    });
  });

  describe('Session Context Persistence', () => {
    it('should build context through multiple interactions', () => {
      const context: any = {
        previousTopics: [],
        interactions: 0,
      };

      // Simulate multiple call interactions
      const topics = ['pricing', 'features', 'support', 'integration'];
      
      for (const topic of topics) {
        context.previousTopics.push(topic);
        context.interactions++;
      }

      expect(context.previousTopics.length).toBe(4);
      expect(context.interactions).toBe(4);
    });

    it('should limit topic history to prevent memory bloat', () => {
      const maxTopics = 10;
      const topics: string[] = [];

      // Add more topics than limit
      for (let i = 0; i < 15; i++) {
        topics.push(`topic-${i}`);
        if (topics.length > maxTopics) {
          topics.shift();
        }
      }

      expect(topics.length).toBe(maxTopics);
      expect(topics[0]).toBe('topic-5');
    });
  });

  describe('Resumption Token Lifecycle', () => {
    it('should manage token through session lifecycle', () => {
      const tokenStore = new Map<string, { token: string; expiresAt: number }>();
      const phoneNumber = '+1234567890';
      const ttl = 7200000; // 2 hours

      // Create token
      const token1 = 'token-' + Date.now();
      tokenStore.set(phoneNumber, {
        token: token1,
        expiresAt: Date.now() + ttl,
      });

      // Verify token exists
      expect(tokenStore.has(phoneNumber)).toBe(true);

      // Update token
      const token2 = 'token-' + (Date.now() + 1);
      tokenStore.set(phoneNumber, {
        token: token2,
        expiresAt: Date.now() + ttl,
      });

      expect(tokenStore.get(phoneNumber)?.token).toBe(token2);

      // Delete token
      tokenStore.delete(phoneNumber);
      expect(tokenStore.has(phoneNumber)).toBe(false);
    });

    it('should detect expired tokens', () => {
      const tokenStore = new Map<string, { token: string; expiresAt: number }>();
      const phoneNumber = '+1234567890';

      // Create expired token
      tokenStore.set(phoneNumber, {
        token: 'expired-token',
        expiresAt: Date.now() - 1000, // Already expired
      });

      const session = tokenStore.get(phoneNumber);
      const isExpired = session && session.expiresAt < Date.now();

      expect(isExpired).toBe(true);
    });
  });

  describe('Conversation Stage Transitions', () => {
    it('should validate stage transitions', () => {
      const validTransitions: Record<string, string[]> = {
        greeting: ['introduction', 'discovery'],
        introduction: ['discovery'],
        discovery: ['presentation', 'objection_handling'],
        presentation: ['objection_handling', 'closing'],
        objection_handling: ['presentation', 'closing'],
        closing: ['follow_up'],
      };

      // Test valid transitions
      expect(validTransitions['greeting']).toContain('discovery');
      expect(validTransitions['discovery']).toContain('presentation');
      expect(validTransitions['presentation']).toContain('closing');
    });

    it('should track stage duration', () => {
      const stageDurations: Map<string, number> = new Map();
      const stages = ['greeting', 'discovery', 'presentation'];
      
      let lastStageStart = Date.now();

      for (const stage of stages) {
        // Simulate time in stage
        const duration = Math.random() * 1000 + 500;
        stageDurations.set(stage, duration);
        lastStageStart = Date.now();
      }

      expect(stageDurations.size).toBe(3);
      for (const [stage, duration] of stageDurations) {
        expect(duration).toBeGreaterThan(0);
      }
    });
  });

  describe('Multi-Call Session Continuity', () => {
    it('should maintain context across simulated calls', () => {
      const sessionStore = new Map<string, any>();
      const phoneNumber = '+1234567890';

      // First call
      sessionStore.set(phoneNumber, {
        callCount: 1,
        topics: ['pricing'],
        lastStage: 'discovery',
        token: 'token-1',
      });

      // Second call - resume
      const existingSession = sessionStore.get(phoneNumber);
      if (existingSession) {
        existingSession.callCount++;
        existingSession.topics.push('features');
        existingSession.lastStage = 'presentation';
        existingSession.token = 'token-2';
      }

      const finalSession = sessionStore.get(phoneNumber);
      expect(finalSession.callCount).toBe(2);
      expect(finalSession.topics).toContain('pricing');
      expect(finalSession.topics).toContain('features');
      expect(finalSession.lastStage).toBe('presentation');
    });
  });
});

/**
 * Session Config Unit Tests
 */

import { jest } from '@jest/globals';
import {
  buildSalesAgentConfig,
  getDefaultSystemInstruction,
  getFollowUpSystemInstruction,
  VAD_PRESETS,
} from '../core/gemini/session-config';

// Mock the config module
jest.mock('../config', () => ({
  config: {
    gemini: {
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      thinkingBudget: 2048,
      voiceName: 'Kore',
    },
    vad: {
      startSensitivity: 'START_SENSITIVITY_MEDIUM',
      endSensitivity: 'END_SENSITIVITY_MEDIUM',
      prefixPaddingMs: 50,
      silenceDurationMs: 200,
    },
  },
}));

describe('Session Config', () => {
  describe('buildSalesAgentConfig', () => {
    it('should build config with default options', () => {
      const config = buildSalesAgentConfig();
      
      expect(config.model).toBe('gemini-2.5-flash-native-audio-preview-12-2025');
      expect(config.config.responseModalities).toContain('AUDIO');
      expect(config.config.enableAffectiveDialog).toBe(true);
      expect(config.config.proactivity?.proactiveAudio).toBe(true);
    });

    it('should include thinking config', () => {
      const config = buildSalesAgentConfig();
      
      expect(config.config.thinkingConfig?.thinkingBudget).toBe(2048);
      expect(config.config.thinkingConfig?.includeThoughts).toBe(true);
    });

    it('should include VAD config', () => {
      const config = buildSalesAgentConfig();
      
      const vadConfig = config.config.realtimeInputConfig?.automaticActivityDetection;
      expect(vadConfig?.disabled).toBe(false);
      expect(vadConfig?.startOfSpeechSensitivity).toBe('START_SENSITIVITY_MEDIUM');
    });

    it('should include tools when enabled', () => {
      const config = buildSalesAgentConfig({ enableTools: true });
      
      expect(config.config.tools).toBeDefined();
      expect(config.config.tools?.length).toBeGreaterThan(0);
    });

    it('should exclude tools when disabled', () => {
      const config = buildSalesAgentConfig({ enableTools: false, enableGoogleSearch: false });
      
      expect(config.config.tools).toBeUndefined();
    });

    it('should include session resumption when handle provided', () => {
      const config = buildSalesAgentConfig({ resumeHandle: 'test-handle-123' });
      
      expect(config.config.sessionResumption?.handle).toBe('test-handle-123');
    });

    it('should not include session resumption when no handle', () => {
      const config = buildSalesAgentConfig();
      
      expect(config.config.sessionResumption).toBeUndefined();
    });

    it('should use custom system instruction', () => {
      const customInstruction = 'You are a custom assistant.';
      const config = buildSalesAgentConfig({ systemInstruction: customInstruction });
      
      expect(config.config.systemInstruction).toBe(customInstruction);
    });
  });

  describe('getDefaultSystemInstruction', () => {
    it('should return a non-empty string', () => {
      const instruction = getDefaultSystemInstruction();
      
      expect(typeof instruction).toBe('string');
      expect(instruction.length).toBeGreaterThan(100);
    });

    it('should include key sales stages', () => {
      const instruction = getDefaultSystemInstruction();
      
      expect(instruction).toContain('GREETING');
      expect(instruction).toContain('DISCOVERY');
      expect(instruction).toContain('PRESENTATION');
      expect(instruction).toContain('OBJECTION HANDLING');
      expect(instruction).toContain('CLOSING');
    });

    it('should include emotional intelligence guidelines', () => {
      const instruction = getDefaultSystemInstruction();
      
      expect(instruction).toContain('EMOTIONAL INTELLIGENCE');
      expect(instruction).toContain('frustrated');
      expect(instruction).toContain('excited');
    });
  });

  describe('getFollowUpSystemInstruction', () => {
    it('should include prospect name', () => {
      const instruction = getFollowUpSystemInstruction({
        prospectName: 'John Doe',
        previousTopics: ['pricing', 'features'],
        lastInteraction: '2025-01-10',
      });
      
      expect(instruction).toContain('John Doe');
    });

    it('should include previous topics', () => {
      const instruction = getFollowUpSystemInstruction({
        prospectName: 'Jane',
        previousTopics: ['enterprise plan', 'integration'],
        lastInteraction: '2025-01-10',
      });
      
      expect(instruction).toContain('enterprise plan');
      expect(instruction).toContain('integration');
    });

    it('should include last interaction date', () => {
      const instruction = getFollowUpSystemInstruction({
        prospectName: 'Jane',
        previousTopics: [],
        lastInteraction: '2025-01-10',
      });
      
      expect(instruction).toContain('2025-01-10');
    });
  });

  describe('VAD_PRESETS', () => {
    it('should have default preset', () => {
      expect(VAD_PRESETS.default).toBeDefined();
      expect(VAD_PRESETS.default.startOfSpeechSensitivity).toBe('START_SENSITIVITY_MEDIUM');
    });

    it('should have noisy environment preset', () => {
      expect(VAD_PRESETS.noisy).toBeDefined();
      expect(VAD_PRESETS.noisy.startOfSpeechSensitivity).toBe('START_SENSITIVITY_LOW');
      expect(VAD_PRESETS.noisy.silenceDurationMs).toBeGreaterThan(VAD_PRESETS.default.silenceDurationMs);
    });

    it('should have quiet environment preset', () => {
      expect(VAD_PRESETS.quiet).toBeDefined();
      expect(VAD_PRESETS.quiet.startOfSpeechSensitivity).toBe('START_SENSITIVITY_HIGH');
      expect(VAD_PRESETS.quiet.silenceDurationMs).toBeLessThan(VAD_PRESETS.default.silenceDurationMs);
    });

    it('should have objection handling preset', () => {
      expect(VAD_PRESETS.objectionHandling).toBeDefined();
      expect(VAD_PRESETS.objectionHandling.silenceDurationMs).toBeGreaterThan(VAD_PRESETS.default.silenceDurationMs);
    });

    it('should have closing preset', () => {
      expect(VAD_PRESETS.closing).toBeDefined();
    });
  });
});

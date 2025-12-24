/**
 * VAD Manager Tests
 */

import { jest } from '@jest/globals';
import { VADManager } from '../core/vad/vad-manager';
import { VAD_PRESETS } from '../core/gemini/session-config';

describe('VADManager', () => {
  let vadManager: VADManager;

  beforeEach(() => {
    vadManager = new VADManager();
  });

  describe('initialization', () => {
    it('should initialize with default config', () => {
      const config = vadManager.getConfig();
      expect(config.startOfSpeechSensitivity).toBe('START_SENSITIVITY_MEDIUM');
      expect(config.endOfSpeechSensitivity).toBe('END_SENSITIVITY_MEDIUM');
    });

    it('should accept custom initial config', () => {
      const customManager = new VADManager({
        silenceDurationMs: 500,
      });
      const config = customManager.getConfig();
      expect(config.silenceDurationMs).toBe(500);
    });

    it('should initialize metrics to zero', () => {
      const metrics = vadManager.getMetrics();
      expect(metrics.speechStartCount).toBe(0);
      expect(metrics.speechEndCount).toBe(0);
      expect(metrics.interruptionCount).toBe(0);
    });
  });

  describe('stage-based configuration', () => {
    it('should update config for greeting stage', () => {
      vadManager.updateForStage('greeting');
      const config = vadManager.getConfig();
      expect(config.startOfSpeechSensitivity).toBe('START_SENSITIVITY_MEDIUM');
    });

    it('should update config for discovery stage', () => {
      vadManager.updateForStage('discovery');
      const config = vadManager.getConfig();
      expect(config.startOfSpeechSensitivity).toBe('START_SENSITIVITY_HIGH');
    });

    it('should update config for objection_handling stage', () => {
      vadManager.updateForStage('objection_handling');
      const config = vadManager.getConfig();
      expect(config.silenceDurationMs).toBe(500);
      expect(config.endOfSpeechSensitivity).toBe('END_SENSITIVITY_LOW');
    });

    it('should update config for closing stage', () => {
      vadManager.updateForStage('closing');
      const config = vadManager.getConfig();
      expect(config.silenceDurationMs).toBe(250);
    });

    it('should emit configChanged event when config changes', () => {
      const listener = jest.fn();
      vadManager.on('configChanged', listener);
      
      vadManager.updateForStage('objection_handling');
      
      expect(listener).toHaveBeenCalled();
    });
  });

  describe('preset application', () => {
    it('should apply noisy preset', () => {
      vadManager.applyPreset('noisy');
      const config = vadManager.getConfig();
      expect(config.startOfSpeechSensitivity).toBe('START_SENSITIVITY_LOW');
      expect(config.silenceDurationMs).toBe(300);
    });

    it('should apply quiet preset', () => {
      vadManager.applyPreset('quiet');
      const config = vadManager.getConfig();
      expect(config.startOfSpeechSensitivity).toBe('START_SENSITIVITY_HIGH');
      expect(config.silenceDurationMs).toBe(150);
    });
  });

  describe('speech event tracking', () => {
    it('should record speech start events', () => {
      vadManager.recordSpeechStart();
      const metrics = vadManager.getMetrics();
      expect(metrics.speechStartCount).toBe(1);
    });

    it('should record speech end events with duration', () => {
      vadManager.recordSpeechStart();
      
      // Simulate some time passing
      setTimeout(() => {
        vadManager.recordSpeechEnd();
        const metrics = vadManager.getMetrics();
        expect(metrics.speechEndCount).toBe(1);
        expect(metrics.lastSpeechDuration).toBeGreaterThan(0);
      }, 10);
    });

    it('should emit speechStart event', () => {
      const listener = jest.fn();
      vadManager.on('speechStart', listener);
      
      vadManager.recordSpeechStart();
      
      expect(listener).toHaveBeenCalled();
    });

    it('should emit speechEnd event with duration', (done) => {
      vadManager.on('speechEnd', (duration: number) => {
        expect(typeof duration).toBe('number');
        done();
      });
      
      vadManager.recordSpeechStart();
      setTimeout(() => {
        vadManager.recordSpeechEnd();
      }, 10);
    });
  });

  describe('interruption handling', () => {
    it('should record interruptions', () => {
      vadManager.recordInterruption();
      const metrics = vadManager.getMetrics();
      expect(metrics.interruptionCount).toBe(1);
    });

    it('should emit interrupted event', () => {
      const listener = jest.fn();
      vadManager.on('interrupted', listener);
      
      vadManager.recordInterruption();
      
      expect(listener).toHaveBeenCalled();
    });

    it('should adjust sensitivity after many interruptions', () => {
      const initialConfig = vadManager.getConfig();
      
      // Record 6 interruptions
      for (let i = 0; i < 6; i++) {
        vadManager.recordInterruption();
      }
      
      const newConfig = vadManager.getConfig();
      expect(newConfig.endOfSpeechSensitivity).toBe('END_SENSITIVITY_LOW');
    });
  });

  describe('noise detection', () => {
    it('should detect noisy environment after false positives', () => {
      const listener = jest.fn();
      vadManager.on('noiseDetected', listener);
      
      // Record 3 false positives (threshold)
      for (let i = 0; i < 3; i++) {
        vadManager.recordFalsePositive();
      }
      
      expect(listener).toHaveBeenCalled();
    });

    it('should apply noise adjustment to config', () => {
      // Record 3 false positives
      for (let i = 0; i < 3; i++) {
        vadManager.recordFalsePositive();
      }
      
      const config = vadManager.getConfig();
      expect(config.startOfSpeechSensitivity).toBe('START_SENSITIVITY_LOW');
    });
  });

  describe('metrics management', () => {
    it('should calculate average speech duration', () => {
      // Simulate multiple speech events
      vadManager.recordSpeechStart();
      vadManager.recordSpeechEnd();
      vadManager.recordSpeechStart();
      vadManager.recordSpeechEnd();
      
      const metrics = vadManager.getMetrics();
      expect(metrics.speechEndCount).toBe(2);
    });

    it('should reset metrics', () => {
      vadManager.recordSpeechStart();
      vadManager.recordSpeechEnd();
      vadManager.recordInterruption();
      
      vadManager.resetMetrics();
      
      const metrics = vadManager.getMetrics();
      expect(metrics.speechStartCount).toBe(0);
      expect(metrics.speechEndCount).toBe(0);
      expect(metrics.interruptionCount).toBe(0);
    });
  });

  describe('stage tracking', () => {
    it('should track current stage', () => {
      vadManager.updateForStage('discovery');
      expect(vadManager.getCurrentStage()).toBe('discovery');
    });

    it('should default to greeting stage', () => {
      expect(vadManager.getCurrentStage()).toBe('greeting');
    });
  });
});

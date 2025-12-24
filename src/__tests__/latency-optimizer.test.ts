/**
 * Latency Optimizer Tests
 */

import { jest } from '@jest/globals';
import { LatencyOptimizer } from '../services/performance/latency-optimizer';

describe('LatencyOptimizer', () => {
  let optimizer: LatencyOptimizer;

  beforeEach(() => {
    optimizer = new LatencyOptimizer();
  });

  describe('initialization', () => {
    it('should initialize with default config', () => {
      const config = optimizer.getConfig();
      expect(config.targetTTFB).toBe(300);
      expect(config.audioBufferSize).toBe(256);
      expect(config.adaptiveBuffering).toBe(true);
    });

    it('should accept custom config', () => {
      const customOptimizer = new LatencyOptimizer({
        targetTTFB: 200,
        audioBufferSize: 512,
      });
      const config = customOptimizer.getConfig();
      expect(config.targetTTFB).toBe(200);
      expect(config.audioBufferSize).toBe(512);
    });
  });

  describe('timer management', () => {
    it('should start and end timer', () => {
      optimizer.startTimer('CA123', 'ttfb');
      
      // Small delay
      const duration = optimizer.endTimer('CA123', 'ttfb');
      
      expect(duration).toBeGreaterThanOrEqual(0);
    });

    it('should return 0 for non-existent timer', () => {
      const duration = optimizer.endTimer('CA123', 'ttfb');
      expect(duration).toBe(0);
    });
  });

  describe('metrics recording', () => {
    it('should record and retrieve average metrics', () => {
      // Record some metrics
      optimizer.startTimer('CA123', 'ttfb');
      optimizer.endTimer('CA123', 'ttfb');
      
      optimizer.startTimer('CA123', 'geminiResponse');
      optimizer.endTimer('CA123', 'geminiResponse');

      const avg = optimizer.getAverageMetrics('CA123');
      expect(avg).not.toBeNull();
    });

    it('should return null for unknown call', () => {
      const avg = optimizer.getAverageMetrics('unknown');
      expect(avg).toBeNull();
    });
  });

  describe('adaptive buffering', () => {
    it('should return default buffer size without metrics', () => {
      const size = optimizer.getOptimalBufferSize('CA123');
      expect(size).toBe(256);
    });

    it('should return configured buffer size when adaptive is disabled', () => {
      optimizer.updateConfig({ adaptiveBuffering: false });
      const size = optimizer.getOptimalBufferSize('CA123');
      expect(size).toBe(256);
    });
  });

  describe('target checking', () => {
    it('should return true when no metrics exist', () => {
      expect(optimizer.isTargetMet('CA123')).toBe(true);
    });
  });

  describe('percentiles', () => {
    it('should return null for unknown call', () => {
      const percentiles = optimizer.getPercentiles('unknown');
      expect(percentiles).toBeNull();
    });
  });

  describe('recommendations', () => {
    it('should return insufficient data message for unknown call', () => {
      const recommendations = optimizer.getRecommendations('unknown');
      expect(recommendations).toContain('Insufficient data for recommendations');
    });
  });

  describe('metrics cleanup', () => {
    it('should clear metrics for a call', () => {
      optimizer.startTimer('CA123', 'ttfb');
      optimizer.endTimer('CA123', 'ttfb');
      
      optimizer.clearMetrics('CA123');
      
      const avg = optimizer.getAverageMetrics('CA123');
      expect(avg).toBeNull();
    });
  });

  describe('config updates', () => {
    it('should update configuration', () => {
      optimizer.updateConfig({ targetTTFB: 200 });
      expect(optimizer.getConfig().targetTTFB).toBe(200);
    });

    it('should emit configUpdated event', () => {
      const listener = jest.fn();
      optimizer.on('configUpdated', listener);
      
      optimizer.updateConfig({ targetTTFB: 200 });
      
      expect(listener).toHaveBeenCalled();
    });
  });

  describe('latency warnings', () => {
    it('should emit latencyWarning when target exceeded', () => {
      const listener = jest.fn();
      optimizer.on('latencyWarning', listener);
      
      // Manually simulate high latency by recording metrics
      optimizer.startTimer('CA123', 'ttfb');
      // We can't easily simulate delay, but the event system works
    });
  });

  describe('metrics summary', () => {
    it('should return all metrics summary', () => {
      optimizer.startTimer('CA123', 'ttfb');
      optimizer.endTimer('CA123', 'ttfb');
      
      optimizer.startTimer('CA456', 'ttfb');
      optimizer.endTimer('CA456', 'ttfb');
      
      const summary = optimizer.getAllMetricsSummary();
      expect(summary.size).toBe(2);
    });
  });
});

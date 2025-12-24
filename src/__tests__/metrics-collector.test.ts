/**
 * Metrics Collector Unit Tests
 */

import { MetricsCollector } from '../services/analytics/metrics';

describe('MetricsCollector', () => {
  let collector: MetricsCollector;

  beforeEach(() => {
    collector = new MetricsCollector();
  });

  describe('call tracking', () => {
    it('should start tracking a call', () => {
      collector.startCall('call-1');
      
      const metrics = collector.getCallMetrics('call-1');
      
      expect(metrics).toBeDefined();
      expect(metrics?.callId).toBe('call-1');
      expect(metrics?.startTime).toBeDefined();
      expect(metrics?.latencyMs).toEqual([]);
      expect(metrics?.interruptionCount).toBe(0);
    });

    it('should end tracking a call', () => {
      collector.startCall('call-1');
      
      // Simulate some time passing
      const metrics = collector.endCall('call-1', 'appointment');
      
      expect(metrics).toBeDefined();
      expect(metrics?.endTime).toBeDefined();
      expect(metrics?.duration).toBeDefined();
      expect(metrics?.conversionResult).toBe('appointment');
    });

    it('should return null for non-existent call', () => {
      const metrics = collector.getCallMetrics('non-existent');
      expect(metrics).toBeNull();
    });
  });

  describe('latency recording', () => {
    it('should record latency for a call', () => {
      collector.startCall('call-1');
      
      collector.recordLatency('call-1', 100);
      collector.recordLatency('call-1', 150);
      collector.recordLatency('call-1', 200);
      
      const metrics = collector.getCallMetrics('call-1');
      expect(metrics?.latencyMs).toEqual([100, 150, 200]);
    });

    it('should calculate average latency', () => {
      collector.startCall('call-1');
      
      collector.recordLatency('call-1', 100);
      collector.recordLatency('call-1', 200);
      collector.recordLatency('call-1', 300);
      
      expect(collector.getAverageLatency()).toBe(200);
    });

    it('should calculate P95 latency', () => {
      collector.startCall('call-1');
      
      // Add 100 latency values
      for (let i = 1; i <= 100; i++) {
        collector.recordLatency('call-1', i * 10);
      }
      
      const p95 = collector.getP95Latency();
      expect(p95).toBeGreaterThanOrEqual(950);
    });
  });

  describe('interruption tracking', () => {
    it('should record interruptions', () => {
      collector.startCall('call-1');
      
      collector.recordInterruption('call-1');
      collector.recordInterruption('call-1');
      
      const metrics = collector.getCallMetrics('call-1');
      expect(metrics?.interruptionCount).toBe(2);
    });

    it('should track total interruptions in VAD metrics', () => {
      collector.startCall('call-1');
      collector.startCall('call-2');
      
      collector.recordInterruption('call-1');
      collector.recordInterruption('call-2');
      collector.recordInterruption('call-2');
      
      const vadMetrics = collector.getVADMetrics();
      expect(vadMetrics.interruptionCount).toBe(3);
    });
  });

  describe('tool call tracking', () => {
    it('should record tool calls', () => {
      collector.startCall('call-1');
      
      collector.recordToolCall('call-1');
      collector.recordToolCall('call-1');
      collector.recordToolCall('call-1');
      
      const metrics = collector.getCallMetrics('call-1');
      expect(metrics?.toolCallCount).toBe(3);
    });
  });

  describe('VAD metrics', () => {
    it('should record false positives', () => {
      collector.recordFalsePositive();
      collector.recordFalsePositive();
      
      const vadMetrics = collector.getVADMetrics();
      expect(vadMetrics.falsePositiveCount).toBe(2);
    });

    it('should record missed detections', () => {
      collector.recordMissedDetection();
      
      const vadMetrics = collector.getVADMetrics();
      expect(vadMetrics.missedDetectionCount).toBe(1);
    });

    it('should calculate average response time', () => {
      collector.startCall('call-1');
      
      collector.recordLatency('call-1', 100);
      collector.recordLatency('call-1', 200);
      
      const vadMetrics = collector.getVADMetrics();
      expect(vadMetrics.averageResponseTime).toBe(150);
    });
  });

  describe('summary statistics', () => {
    it('should return correct summary', () => {
      collector.startCall('call-1');
      collector.startCall('call-2');
      
      collector.recordLatency('call-1', 100);
      collector.recordLatency('call-2', 200);
      collector.recordInterruption('call-1');
      
      collector.endCall('call-1');
      collector.endCall('call-2');
      
      const summary = collector.getSummary();
      
      expect(summary.totalCalls).toBe(2);
      expect(summary.averageLatencyMs).toBe(150);
      expect(summary.totalInterruptions).toBe(1);
    });

    it('should handle empty state', () => {
      const summary = collector.getSummary();
      
      expect(summary.totalCalls).toBe(0);
      expect(summary.averageLatencyMs).toBe(0);
      expect(summary.averageCallDuration).toBe(0);
    });
  });

  describe('reset', () => {
    it('should reset all metrics', () => {
      collector.startCall('call-1');
      collector.recordLatency('call-1', 100);
      collector.recordInterruption('call-1');
      collector.recordFalsePositive();
      
      collector.reset();
      
      expect(collector.getCallMetrics('call-1')).toBeNull();
      expect(collector.getAverageLatency()).toBe(0);
      expect(collector.getVADMetrics().interruptionCount).toBe(0);
    });
  });
});

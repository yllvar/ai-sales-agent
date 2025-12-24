/**
 * Voice AI Sales Agent - Metrics Collector
 * 
 * Collects and tracks performance metrics
 */

import { CallMetrics, VADMetrics } from '../../types';

export class MetricsCollector {
  private callMetrics: Map<string, CallMetrics> = new Map();
  private vadMetrics: VADMetrics = {
    interruptionCount: 0,
    falsePositiveCount: 0,
    missedDetectionCount: 0,
    averageResponseTime: 0,
  };
  private responseTimes: number[] = [];

  /**
   * Start tracking a call
   */
  startCall(callId: string): void {
    this.callMetrics.set(callId, {
      callId,
      startTime: Date.now(),
      latencyMs: [],
      interruptionCount: 0,
      toolCallCount: 0,
    });
  }

  /**
   * End tracking a call
   */
  endCall(callId: string, conversionResult?: CallMetrics['conversionResult']): CallMetrics | null {
    const metrics = this.callMetrics.get(callId);
    if (metrics) {
      metrics.endTime = Date.now();
      metrics.duration = metrics.endTime - metrics.startTime;
      metrics.conversionResult = conversionResult;
      return metrics;
    }
    return null;
  }

  /**
   * Record latency for a call
   */
  recordLatency(callId: string, latencyMs: number): void {
    const metrics = this.callMetrics.get(callId);
    if (metrics) {
      metrics.latencyMs.push(latencyMs);
    }
    this.responseTimes.push(latencyMs);
    this.updateAverageResponseTime();
  }

  /**
   * Record an interruption
   */
  recordInterruption(callId: string): void {
    const metrics = this.callMetrics.get(callId);
    if (metrics) {
      metrics.interruptionCount++;
    }
    this.vadMetrics.interruptionCount++;
  }

  /**
   * Record a tool call
   */
  recordToolCall(callId: string): void {
    const metrics = this.callMetrics.get(callId);
    if (metrics) {
      metrics.toolCallCount++;
    }
  }

  /**
   * Record VAD false positive
   */
  recordFalsePositive(): void {
    this.vadMetrics.falsePositiveCount++;
  }

  /**
   * Record VAD missed detection
   */
  recordMissedDetection(): void {
    this.vadMetrics.missedDetectionCount++;
  }

  /**
   * Update average response time
   */
  private updateAverageResponseTime(): void {
    if (this.responseTimes.length > 0) {
      const sum = this.responseTimes.reduce((a, b) => a + b, 0);
      this.vadMetrics.averageResponseTime = sum / this.responseTimes.length;
    }
  }

  /**
   * Get metrics for a call
   */
  getCallMetrics(callId: string): CallMetrics | null {
    return this.callMetrics.get(callId) || null;
  }

  /**
   * Get VAD metrics
   */
  getVADMetrics(): VADMetrics {
    return { ...this.vadMetrics };
  }

  /**
   * Get average latency across all calls
   */
  getAverageLatency(): number {
    if (this.responseTimes.length === 0) return 0;
    const sum = this.responseTimes.reduce((a, b) => a + b, 0);
    return sum / this.responseTimes.length;
  }

  /**
   * Get P95 latency
   */
  getP95Latency(): number {
    if (this.responseTimes.length === 0) return 0;
    const sorted = [...this.responseTimes].sort((a, b) => a - b);
    const index = Math.floor(sorted.length * 0.95);
    return sorted[index];
  }

  /**
   * Get summary statistics
   */
  getSummary(): {
    totalCalls: number;
    averageLatencyMs: number;
    p95LatencyMs: number;
    totalInterruptions: number;
    averageCallDuration: number;
  } {
    const calls = Array.from(this.callMetrics.values());
    const completedCalls = calls.filter(c => c.duration !== undefined);
    
    return {
      totalCalls: calls.length,
      averageLatencyMs: this.getAverageLatency(),
      p95LatencyMs: this.getP95Latency(),
      totalInterruptions: this.vadMetrics.interruptionCount,
      averageCallDuration: completedCalls.length > 0
        ? completedCalls.reduce((sum, c) => sum + (c.duration || 0), 0) / completedCalls.length
        : 0,
    };
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.callMetrics.clear();
    this.responseTimes = [];
    this.vadMetrics = {
      interruptionCount: 0,
      falsePositiveCount: 0,
      missedDetectionCount: 0,
      averageResponseTime: 0,
    };
  }
}

export default MetricsCollector;

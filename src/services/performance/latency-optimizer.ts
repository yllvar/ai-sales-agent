/**
 * Latency Optimizer
 * 
 * Optimizes audio processing and network latency for < 300ms TTFB
 */

import { EventEmitter } from 'events';

export interface LatencyMetrics {
  ttfb: number;           // Time to first byte
  audioProcessing: number; // Audio processing time
  networkRoundTrip: number; // Network round trip time
  geminiResponse: number;  // Gemini API response time
  totalLatency: number;    // Total end-to-end latency
}

export interface LatencyConfig {
  targetTTFB: number;           // Target TTFB in ms (default: 300)
  audioBufferSize: number;      // Audio buffer size (default: 256)
  prefetchEnabled: boolean;     // Enable response prefetching
  compressionEnabled: boolean;  // Enable audio compression
  adaptiveBuffering: boolean;   // Enable adaptive buffer sizing
}

export class LatencyOptimizer extends EventEmitter {
  private config: LatencyConfig;
  private metrics: Map<string, LatencyMetrics[]> = new Map();
  private timers: Map<string, Map<string, number>> = new Map();
  private readonly maxMetricsHistory = 100;

  constructor(config: Partial<LatencyConfig> = {}) {
    super();
    this.config = {
      targetTTFB: 300,
      audioBufferSize: 256,
      prefetchEnabled: true,
      compressionEnabled: false,
      adaptiveBuffering: true,
      ...config,
    };
  }

  /**
   * Start timing a latency measurement
   */
  startTimer(callSid: string, metric: keyof LatencyMetrics): void {
    if (!this.timers.has(callSid)) {
      this.timers.set(callSid, new Map());
    }
    this.timers.get(callSid)!.set(metric, performance.now());
  }

  /**
   * End timing and record the measurement
   */
  endTimer(callSid: string, metric: keyof LatencyMetrics): number {
    const callTimers = this.timers.get(callSid);
    if (!callTimers || !callTimers.has(metric)) {
      return 0;
    }

    const startTime = callTimers.get(metric)!;
    const duration = performance.now() - startTime;
    callTimers.delete(metric);

    this.recordMetric(callSid, metric, duration);
    return duration;
  }

  /**
   * Record a latency metric
   */
  private recordMetric(callSid: string, metric: keyof LatencyMetrics, value: number): void {
    if (!this.metrics.has(callSid)) {
      this.metrics.set(callSid, []);
    }

    const callMetrics = this.metrics.get(callSid)!;
    
    // Find or create current metrics entry
    let current = callMetrics[callMetrics.length - 1];
    if (!current || current.totalLatency > 0) {
      current = {
        ttfb: 0,
        audioProcessing: 0,
        networkRoundTrip: 0,
        geminiResponse: 0,
        totalLatency: 0,
      };
      callMetrics.push(current);
    }

    (current as any)[metric] = value;

    // Calculate total latency when all metrics are recorded
    if (current.ttfb > 0 || current.geminiResponse > 0) {
      current.totalLatency = current.ttfb + current.audioProcessing + 
                             current.networkRoundTrip + current.geminiResponse;
      
      // Check if we're meeting target
      if (current.ttfb > this.config.targetTTFB) {
        this.emit('latencyWarning', callSid, current);
      }
    }

    // Limit history
    if (callMetrics.length > this.maxMetricsHistory) {
      callMetrics.shift();
    }
  }

  /**
   * Get average latency metrics for a call
   */
  getAverageMetrics(callSid: string): LatencyMetrics | null {
    const callMetrics = this.metrics.get(callSid);
    if (!callMetrics || callMetrics.length === 0) {
      return null;
    }

    const count = callMetrics.length;
    const sum = callMetrics.reduce((acc, m) => ({
      ttfb: acc.ttfb + m.ttfb,
      audioProcessing: acc.audioProcessing + m.audioProcessing,
      networkRoundTrip: acc.networkRoundTrip + m.networkRoundTrip,
      geminiResponse: acc.geminiResponse + m.geminiResponse,
      totalLatency: acc.totalLatency + m.totalLatency,
    }), {
      ttfb: 0,
      audioProcessing: 0,
      networkRoundTrip: 0,
      geminiResponse: 0,
      totalLatency: 0,
    });

    return {
      ttfb: sum.ttfb / count,
      audioProcessing: sum.audioProcessing / count,
      networkRoundTrip: sum.networkRoundTrip / count,
      geminiResponse: sum.geminiResponse / count,
      totalLatency: sum.totalLatency / count,
    };
  }

  /**
   * Get optimal buffer size based on current latency
   */
  getOptimalBufferSize(callSid: string): number {
    if (!this.config.adaptiveBuffering) {
      return this.config.audioBufferSize;
    }

    const avg = this.getAverageMetrics(callSid);
    if (!avg) {
      return this.config.audioBufferSize;
    }

    // If latency is high, reduce buffer size for lower latency
    // If latency is low, we can afford larger buffers for stability
    if (avg.totalLatency > this.config.targetTTFB * 1.5) {
      return Math.max(128, this.config.audioBufferSize / 2);
    } else if (avg.totalLatency < this.config.targetTTFB * 0.5) {
      return Math.min(512, this.config.audioBufferSize * 2);
    }

    return this.config.audioBufferSize;
  }

  /**
   * Check if latency target is being met
   */
  isTargetMet(callSid: string): boolean {
    const avg = this.getAverageMetrics(callSid);
    return avg ? avg.ttfb <= this.config.targetTTFB : true;
  }

  /**
   * Get latency percentiles
   */
  getPercentiles(callSid: string): { p50: number; p90: number; p99: number } | null {
    const callMetrics = this.metrics.get(callSid);
    if (!callMetrics || callMetrics.length === 0) {
      return null;
    }

    const sorted = [...callMetrics].sort((a, b) => a.ttfb - b.ttfb);
    const len = sorted.length;

    return {
      p50: sorted[Math.floor(len * 0.5)]?.ttfb || 0,
      p90: sorted[Math.floor(len * 0.9)]?.ttfb || 0,
      p99: sorted[Math.floor(len * 0.99)]?.ttfb || 0,
    };
  }

  /**
   * Get optimization recommendations
   */
  getRecommendations(callSid: string): string[] {
    const recommendations: string[] = [];
    const avg = this.getAverageMetrics(callSid);

    if (!avg) {
      return ['Insufficient data for recommendations'];
    }

    if (avg.audioProcessing > 50) {
      recommendations.push('Consider reducing audio buffer size for faster processing');
    }

    if (avg.networkRoundTrip > 100) {
      recommendations.push('Network latency is high - consider edge deployment');
    }

    if (avg.geminiResponse > 200) {
      recommendations.push('Gemini response time is high - check API quota and region');
    }

    if (avg.ttfb > this.config.targetTTFB) {
      recommendations.push(`TTFB (${avg.ttfb.toFixed(0)}ms) exceeds target (${this.config.targetTTFB}ms)`);
    }

    if (recommendations.length === 0) {
      recommendations.push('All latency metrics are within acceptable ranges');
    }

    return recommendations;
  }

  /**
   * Clear metrics for a call
   */
  clearMetrics(callSid: string): void {
    this.metrics.delete(callSid);
    this.timers.delete(callSid);
  }

  /**
   * Get all metrics summary
   */
  getAllMetricsSummary(): Map<string, LatencyMetrics | null> {
    const summary = new Map<string, LatencyMetrics | null>();
    for (const callSid of this.metrics.keys()) {
      summary.set(callSid, this.getAverageMetrics(callSid));
    }
    return summary;
  }

  /**
   * Get configuration
   */
  getConfig(): LatencyConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<LatencyConfig>): void {
    this.config = { ...this.config, ...config };
    this.emit('configUpdated', this.config);
  }
}

export default LatencyOptimizer;

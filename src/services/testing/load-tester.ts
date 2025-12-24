/**
 * Load Tester
 * 
 * Simulates concurrent call load for performance testing
 */

import { EventEmitter } from 'events';

export interface LoadTestConfig {
  concurrentCalls: number;
  callDurationMs: number;
  rampUpTimeMs: number;
  testDurationMs: number;
  audioChunksPerSecond: number;
}

export interface LoadTestResult {
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  averageLatency: number;
  p50Latency: number;
  p90Latency: number;
  p99Latency: number;
  maxLatency: number;
  minLatency: number;
  throughput: number; // calls per second
  errorRate: number;
  duration: number;
  peakConcurrency: number;
}

export interface CallSimulation {
  id: string;
  startTime: number;
  endTime?: number;
  latencies: number[];
  audioChunksSent: number;
  audioChunksReceived: number;
  status: 'running' | 'completed' | 'failed';
  error?: string;
}

export class LoadTester extends EventEmitter {
  private config: LoadTestConfig;
  private simulations: Map<string, CallSimulation> = new Map();
  private isRunning = false;
  private startTime = 0;
  private allLatencies: number[] = [];

  constructor(config: Partial<LoadTestConfig> = {}) {
    super();
    this.config = {
      concurrentCalls: 10,
      callDurationMs: 30000,
      rampUpTimeMs: 5000,
      testDurationMs: 60000,
      audioChunksPerSecond: 50,
      ...config,
    };
  }

  /**
   * Start load test
   */
  async start(): Promise<LoadTestResult> {
    if (this.isRunning) {
      throw new Error('Load test already running');
    }

    this.isRunning = true;
    this.startTime = Date.now();
    this.simulations.clear();
    this.allLatencies = [];

    console.log(`LoadTester: Starting test with ${this.config.concurrentCalls} concurrent calls`);
    this.emit('testStarted', this.config);

    try {
      // Ramp up calls gradually
      await this.rampUp();

      // Wait for test duration
      await this.runTest();

      // Wait for all calls to complete
      await this.waitForCompletion();

      const result = this.calculateResults();
      this.emit('testCompleted', result);
      return result;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Stop load test
   */
  stop(): void {
    this.isRunning = false;
    for (const sim of this.simulations.values()) {
      if (sim.status === 'running') {
        sim.status = 'completed';
        sim.endTime = Date.now();
      }
    }
    this.emit('testStopped');
  }

  /**
   * Ramp up calls gradually
   */
  private async rampUp(): Promise<void> {
    const callsToStart = this.config.concurrentCalls;
    const intervalMs = this.config.rampUpTimeMs / callsToStart;

    for (let i = 0; i < callsToStart && this.isRunning; i++) {
      this.startSimulatedCall();
      await this.delay(intervalMs);
    }
  }

  /**
   * Run the main test
   */
  private async runTest(): Promise<void> {
    const endTime = this.startTime + this.config.testDurationMs;

    while (Date.now() < endTime && this.isRunning) {
      // Maintain concurrent call count
      const runningCalls = Array.from(this.simulations.values())
        .filter(s => s.status === 'running').length;

      if (runningCalls < this.config.concurrentCalls) {
        this.startSimulatedCall();
      }

      await this.delay(100);
    }
  }

  /**
   * Wait for all calls to complete
   */
  private async waitForCompletion(): Promise<void> {
    const timeout = Date.now() + this.config.callDurationMs + 5000;

    while (Date.now() < timeout) {
      const runningCalls = Array.from(this.simulations.values())
        .filter(s => s.status === 'running').length;

      if (runningCalls === 0) {
        break;
      }

      await this.delay(100);
    }
  }

  /**
   * Start a simulated call
   */
  private startSimulatedCall(): void {
    const id = `sim-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const simulation: CallSimulation = {
      id,
      startTime: Date.now(),
      latencies: [],
      audioChunksSent: 0,
      audioChunksReceived: 0,
      status: 'running',
    };

    this.simulations.set(id, simulation);
    this.emit('callStarted', id);

    // Simulate call
    this.simulateCall(simulation);
  }

  /**
   * Simulate a call with audio exchange
   */
  private async simulateCall(simulation: CallSimulation): Promise<void> {
    const callEndTime = simulation.startTime + this.config.callDurationMs;
    const chunkIntervalMs = 1000 / this.config.audioChunksPerSecond;

    try {
      while (Date.now() < callEndTime && this.isRunning && simulation.status === 'running') {
        // Simulate sending audio chunk
        const sendStart = performance.now();
        simulation.audioChunksSent++;

        // Simulate processing delay (random 10-100ms)
        const processingDelay = 10 + Math.random() * 90;
        await this.delay(processingDelay);

        // Simulate receiving response
        simulation.audioChunksReceived++;
        const latency = performance.now() - sendStart;
        simulation.latencies.push(latency);
        this.allLatencies.push(latency);

        this.emit('audioExchange', simulation.id, latency);

        // Wait for next chunk
        await this.delay(chunkIntervalMs - processingDelay);
      }

      simulation.status = 'completed';
      simulation.endTime = Date.now();
      this.emit('callCompleted', simulation.id);
    } catch (error) {
      simulation.status = 'failed';
      simulation.error = (error as Error).message;
      simulation.endTime = Date.now();
      this.emit('callFailed', simulation.id, error);
    }
  }

  /**
   * Calculate test results
   */
  private calculateResults(): LoadTestResult {
    const simulations = Array.from(this.simulations.values());
    const successful = simulations.filter(s => s.status === 'completed');
    const failed = simulations.filter(s => s.status === 'failed');

    // Sort latencies for percentile calculation
    const sortedLatencies = [...this.allLatencies].sort((a, b) => a - b);
    const len = sortedLatencies.length;

    const duration = Date.now() - this.startTime;
    const peakConcurrency = Math.max(
      ...simulations.map((_, i, arr) => 
        arr.filter(s => s.status === 'running' || 
          (s.startTime <= arr[i].startTime && (!s.endTime || s.endTime >= arr[i].startTime))
        ).length
      )
    );

    return {
      totalCalls: simulations.length,
      successfulCalls: successful.length,
      failedCalls: failed.length,
      averageLatency: len > 0 ? this.allLatencies.reduce((a, b) => a + b, 0) / len : 0,
      p50Latency: len > 0 ? sortedLatencies[Math.floor(len * 0.5)] : 0,
      p90Latency: len > 0 ? sortedLatencies[Math.floor(len * 0.9)] : 0,
      p99Latency: len > 0 ? sortedLatencies[Math.floor(len * 0.99)] : 0,
      maxLatency: len > 0 ? Math.max(...sortedLatencies) : 0,
      minLatency: len > 0 ? Math.min(...sortedLatencies) : 0,
      throughput: simulations.length / (duration / 1000),
      errorRate: simulations.length > 0 ? failed.length / simulations.length : 0,
      duration,
      peakConcurrency,
    };
  }

  /**
   * Get current status
   */
  getStatus(): {
    isRunning: boolean;
    elapsed: number;
    activeCalls: number;
    completedCalls: number;
    failedCalls: number;
  } {
    const simulations = Array.from(this.simulations.values());
    return {
      isRunning: this.isRunning,
      elapsed: this.isRunning ? Date.now() - this.startTime : 0,
      activeCalls: simulations.filter(s => s.status === 'running').length,
      completedCalls: simulations.filter(s => s.status === 'completed').length,
      failedCalls: simulations.filter(s => s.status === 'failed').length,
    };
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Format results for display
   */
  static formatResults(result: LoadTestResult): string {
    return `
Load Test Results
=================
Duration: ${(result.duration / 1000).toFixed(1)}s
Total Calls: ${result.totalCalls}
Successful: ${result.successfulCalls}
Failed: ${result.failedCalls}
Error Rate: ${(result.errorRate * 100).toFixed(2)}%
Peak Concurrency: ${result.peakConcurrency}
Throughput: ${result.throughput.toFixed(2)} calls/sec

Latency (ms):
  Average: ${result.averageLatency.toFixed(2)}
  Min: ${result.minLatency.toFixed(2)}
  P50: ${result.p50Latency.toFixed(2)}
  P90: ${result.p90Latency.toFixed(2)}
  P99: ${result.p99Latency.toFixed(2)}
  Max: ${result.maxLatency.toFixed(2)}
`.trim();
  }
}

export default LoadTester;

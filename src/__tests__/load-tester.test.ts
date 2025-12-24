/**
 * Load Tester Tests
 */

import { jest } from '@jest/globals';
import { LoadTester } from '../services/testing/load-tester';

describe('LoadTester', () => {
  let tester: LoadTester;

  beforeEach(() => {
    tester = new LoadTester({
      concurrentCalls: 2,
      callDurationMs: 100,
      rampUpTimeMs: 50,
      testDurationMs: 200,
      audioChunksPerSecond: 10,
    });
  });

  afterEach(() => {
    tester.stop();
  });

  describe('initialization', () => {
    it('should create load tester with default config', () => {
      const defaultTester = new LoadTester();
      expect(defaultTester).toBeDefined();
    });

    it('should accept custom config', () => {
      expect(tester).toBeDefined();
    });
  });

  describe('status', () => {
    it('should return initial status', () => {
      const status = tester.getStatus();
      
      expect(status.isRunning).toBe(false);
      expect(status.activeCalls).toBe(0);
      expect(status.completedCalls).toBe(0);
      expect(status.failedCalls).toBe(0);
    });
  });

  describe('test execution', () => {
    it('should run load test', async () => {
      const result = await tester.start();
      
      expect(result.totalCalls).toBeGreaterThan(0);
      expect(result.duration).toBeGreaterThan(0);
    }, 10000);

    it('should not start if already running', async () => {
      // Start first test
      const testPromise = tester.start();
      
      // Try to start second test
      await expect(tester.start()).rejects.toThrow('Load test already running');
      
      // Wait for first test to complete
      await testPromise;
    }, 10000);

    it('should stop running test', async () => {
      // Start test in background
      const testPromise = tester.start();
      
      // Stop after short delay
      await new Promise(resolve => setTimeout(resolve, 50));
      tester.stop();
      
      // Wait for test to complete
      await testPromise;
      
      const status = tester.getStatus();
      expect(status.isRunning).toBe(false);
    }, 10000);
  });

  describe('results', () => {
    it('should calculate latency percentiles', async () => {
      const result = await tester.start();
      
      expect(result.p50Latency).toBeGreaterThanOrEqual(0);
      expect(result.p90Latency).toBeGreaterThanOrEqual(result.p50Latency);
      expect(result.p99Latency).toBeGreaterThanOrEqual(result.p90Latency);
    }, 10000);

    it('should calculate throughput', async () => {
      const result = await tester.start();
      
      expect(result.throughput).toBeGreaterThan(0);
    }, 10000);

    it('should calculate error rate', async () => {
      const result = await tester.start();
      
      expect(result.errorRate).toBeGreaterThanOrEqual(0);
      expect(result.errorRate).toBeLessThanOrEqual(1);
    }, 10000);
  });

  describe('events', () => {
    it('should emit testStarted event', async () => {
      const listener = jest.fn();
      tester.on('testStarted', listener);
      
      await tester.start();
      
      expect(listener).toHaveBeenCalled();
    }, 10000);

    it('should emit testCompleted event', async () => {
      const listener = jest.fn();
      tester.on('testCompleted', listener);
      
      await tester.start();
      
      expect(listener).toHaveBeenCalled();
    }, 10000);

    it('should emit callStarted events', async () => {
      const listener = jest.fn();
      tester.on('callStarted', listener);
      
      await tester.start();
      
      expect(listener).toHaveBeenCalled();
    }, 10000);
  });

  describe('result formatting', () => {
    it('should format results for display', async () => {
      const result = await tester.start();
      const formatted = LoadTester.formatResults(result);
      
      expect(formatted).toContain('Load Test Results');
      expect(formatted).toContain('Total Calls');
      expect(formatted).toContain('Latency');
      expect(formatted).toContain('P50');
      expect(formatted).toContain('P90');
      expect(formatted).toContain('P99');
    }, 10000);
  });
});

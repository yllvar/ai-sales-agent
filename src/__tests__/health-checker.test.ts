/**
 * Health Checker Tests
 */

import { jest } from '@jest/globals';
import { 
  HealthChecker, 
  createMemoryHealthCheck,
  createRedisHealthCheck,
  createGeminiHealthCheck,
  createTwilioHealthCheck,
} from '../services/monitoring/health-checker';

describe('HealthChecker', () => {
  let checker: HealthChecker;

  beforeEach(() => {
    checker = new HealthChecker(1000);
  });

  afterEach(() => {
    checker.stop();
  });

  describe('initialization', () => {
    it('should create health checker', () => {
      expect(checker).toBeDefined();
    });

    it('should track uptime', () => {
      const uptime = checker.getUptime();
      expect(uptime).toBeGreaterThanOrEqual(0);
    });

    it('should format uptime', () => {
      const formatted = checker.getFormattedUptime();
      expect(formatted).toContain('s');
    });
  });

  describe('check registration', () => {
    it('should register health check', () => {
      checker.registerCheck('test', async () => ({
        name: 'test',
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      }));

      // Should not throw
      expect(true).toBe(true);
    });

    it('should unregister health check', () => {
      checker.registerCheck('test', async () => ({
        name: 'test',
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      }));

      checker.unregisterCheck('test');
      
      const health = checker.getComponentHealth('test');
      expect(health).toBeNull();
    });
  });

  describe('running checks', () => {
    it('should run single check', async () => {
      checker.registerCheck('test', async () => ({
        name: 'test',
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      }));

      const result = await checker.runCheck('test');
      
      expect(result).not.toBeNull();
      expect(result?.status).toBe('healthy');
    });

    it('should return null for unknown check', async () => {
      const result = await checker.runCheck('unknown');
      expect(result).toBeNull();
    });

    it('should run all checks', async () => {
      checker.registerCheck('check1', async () => ({
        name: 'check1',
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      }));

      checker.registerCheck('check2', async () => ({
        name: 'check2',
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      }));

      const results = await checker.runAllChecks();
      
      expect(results.size).toBe(2);
    });

    it('should handle check errors', async () => {
      checker.registerCheck('failing', async () => {
        throw new Error('Check failed');
      });

      const result = await checker.runCheck('failing');
      
      expect(result?.status).toBe('unhealthy');
      expect(result?.message).toContain('Check failed');
    });
  });

  describe('system health', () => {
    it('should return system health summary', async () => {
      checker.registerCheck('test', async () => ({
        name: 'test',
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      }));

      await checker.runAllChecks();
      
      const health = checker.getSystemHealth();
      
      expect(health.status).toBe('healthy');
      expect(health.components.length).toBe(1);
      expect(health.uptime).toBeGreaterThanOrEqual(0);
    });

    it('should return degraded status when component is degraded', async () => {
      checker.registerCheck('degraded', async () => ({
        name: 'degraded',
        status: 'degraded',
        lastCheck: new Date().toISOString(),
      }));

      await checker.runAllChecks();
      
      const health = checker.getSystemHealth();
      expect(health.status).toBe('degraded');
    });

    it('should return unhealthy status when component is unhealthy', async () => {
      checker.registerCheck('unhealthy', async () => ({
        name: 'unhealthy',
        status: 'unhealthy',
        lastCheck: new Date().toISOString(),
      }));

      await checker.runAllChecks();
      
      const health = checker.getSystemHealth();
      expect(health.status).toBe('unhealthy');
    });

    it('should include metrics in health summary', () => {
      const health = checker.getSystemHealth({
        activeCalls: 5,
        totalCalls: 100,
        averageLatency: 150,
        errorRate: 0.02,
      });

      expect(health.metrics.activeCalls).toBe(5);
      expect(health.metrics.totalCalls).toBe(100);
    });
  });

  describe('periodic checks', () => {
    it('should start and stop periodic checks', () => {
      checker.start();
      // Should not throw
      expect(true).toBe(true);
      
      checker.stop();
      // Should not throw
      expect(true).toBe(true);
    });
  });

  describe('events', () => {
    it('should emit componentUnhealthy event', async () => {
      const listener = jest.fn();
      checker.on('componentUnhealthy', listener);

      checker.registerCheck('unhealthy', async () => ({
        name: 'unhealthy',
        status: 'unhealthy',
        lastCheck: new Date().toISOString(),
      }));

      await checker.runAllChecks();

      expect(listener).toHaveBeenCalled();
    });

    it('should emit healthCheck event', async () => {
      const listener = jest.fn();
      checker.on('healthCheck', listener);

      checker.registerCheck('test', async () => ({
        name: 'test',
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      }));

      await checker.runAllChecks();

      expect(listener).toHaveBeenCalledWith('healthy');
    });
  });
});

describe('Health Check Factories', () => {
  describe('createMemoryHealthCheck', () => {
    it('should create memory health check', async () => {
      const check = createMemoryHealthCheck();
      const result = await check();

      expect(result.name).toBe('memory');
      expect(['healthy', 'degraded', 'unhealthy']).toContain(result.status);
      expect(result.details).toBeDefined();
    });
  });

  describe('createRedisHealthCheck', () => {
    it('should return unhealthy when client is null', async () => {
      const check = createRedisHealthCheck(() => null);
      const result = await check();

      expect(result.name).toBe('redis');
      expect(result.status).toBe('unhealthy');
    });

    it('should return healthy when ping succeeds', async () => {
      const mockClient = {
        ping: jest.fn<() => Promise<string>>().mockResolvedValue('PONG'),
      };
      const check = createRedisHealthCheck(() => mockClient);
      const result = await check();

      expect(result.name).toBe('redis');
      expect(result.status).toBe('healthy');
    });
  });

  describe('createGeminiHealthCheck', () => {
    it('should create gemini health check', async () => {
      const check = createGeminiHealthCheck(() => 5);
      const result = await check();

      expect(result.name).toBe('gemini');
      expect(result.status).toBe('healthy');
      expect(result.details?.activeConnections).toBe(5);
    });
  });

  describe('createTwilioHealthCheck', () => {
    it('should create twilio health check', async () => {
      const check = createTwilioHealthCheck(() => 3);
      const result = await check();

      expect(result.name).toBe('twilio');
      expect(result.status).toBe('healthy');
      expect(result.details?.activeStreams).toBe(3);
    });
  });
});

/**
 * Health Checker
 * 
 * Comprehensive health monitoring for all system components
 */

import { EventEmitter } from 'events';

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';

export interface ComponentHealth {
  name: string;
  status: HealthStatus;
  latency?: number;
  message?: string;
  lastCheck: string;
  details?: Record<string, any>;
}

export interface SystemHealth {
  status: HealthStatus;
  timestamp: string;
  uptime: number;
  components: ComponentHealth[];
  metrics: {
    activeCalls: number;
    totalCalls: number;
    averageLatency: number;
    errorRate: number;
  };
}

export type HealthCheckFn = () => Promise<ComponentHealth>;

export class HealthChecker extends EventEmitter {
  private checks: Map<string, HealthCheckFn> = new Map();
  private lastResults: Map<string, ComponentHealth> = new Map();
  private checkInterval: NodeJS.Timeout | null = null;
  private readonly intervalMs: number;
  private startTime: number;

  constructor(intervalMs: number = 30000) {
    super();
    this.intervalMs = intervalMs;
    this.startTime = Date.now();
  }

  /**
   * Register a health check
   */
  registerCheck(name: string, checkFn: HealthCheckFn): void {
    this.checks.set(name, checkFn);
    console.log(`HealthChecker: Registered check for ${name}`);
  }

  /**
   * Unregister a health check
   */
  unregisterCheck(name: string): void {
    this.checks.delete(name);
    this.lastResults.delete(name);
  }

  /**
   * Start periodic health checks
   */
  start(): void {
    if (this.checkInterval) {
      return;
    }

    // Run initial check
    this.runAllChecks();

    // Schedule periodic checks
    this.checkInterval = setInterval(() => {
      this.runAllChecks();
    }, this.intervalMs);

    console.log(`HealthChecker: Started with ${this.intervalMs}ms interval`);
  }

  /**
   * Stop periodic health checks
   */
  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
      console.log('HealthChecker: Stopped');
    }
  }

  /**
   * Run all health checks
   */
  async runAllChecks(): Promise<Map<string, ComponentHealth>> {
    const results = new Map<string, ComponentHealth>();

    for (const [name, checkFn] of this.checks) {
      try {
        const startTime = performance.now();
        const result = await checkFn();
        result.latency = performance.now() - startTime;
        results.set(name, result);
        this.lastResults.set(name, result);

        if (result.status !== 'healthy') {
          this.emit('componentUnhealthy', name, result);
        }
      } catch (error) {
        const errorResult: ComponentHealth = {
          name,
          status: 'unhealthy',
          message: (error as Error).message,
          lastCheck: new Date().toISOString(),
        };
        results.set(name, errorResult);
        this.lastResults.set(name, errorResult);
        this.emit('checkError', name, error);
      }
    }

    // Emit overall status
    const overallStatus = this.calculateOverallStatus(results);
    this.emit('healthCheck', overallStatus);

    return results;
  }

  /**
   * Run a single health check
   */
  async runCheck(name: string): Promise<ComponentHealth | null> {
    const checkFn = this.checks.get(name);
    if (!checkFn) {
      return null;
    }

    try {
      const startTime = performance.now();
      const result = await checkFn();
      result.latency = performance.now() - startTime;
      this.lastResults.set(name, result);
      return result;
    } catch (error) {
      const errorResult: ComponentHealth = {
        name,
        status: 'unhealthy',
        message: (error as Error).message,
        lastCheck: new Date().toISOString(),
      };
      this.lastResults.set(name, errorResult);
      return errorResult;
    }
  }

  /**
   * Calculate overall system status
   */
  private calculateOverallStatus(results: Map<string, ComponentHealth>): HealthStatus {
    let hasUnhealthy = false;
    let hasDegraded = false;

    for (const result of results.values()) {
      if (result.status === 'unhealthy') {
        hasUnhealthy = true;
      } else if (result.status === 'degraded') {
        hasDegraded = true;
      }
    }

    if (hasUnhealthy) {
      return 'unhealthy';
    }
    if (hasDegraded) {
      return 'degraded';
    }
    return 'healthy';
  }

  /**
   * Get system health summary
   */
  getSystemHealth(metrics?: {
    activeCalls: number;
    totalCalls: number;
    averageLatency: number;
    errorRate: number;
  }): SystemHealth {
    const components = Array.from(this.lastResults.values());
    const status = this.calculateOverallStatus(this.lastResults);

    return {
      status,
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      components,
      metrics: metrics || {
        activeCalls: 0,
        totalCalls: 0,
        averageLatency: 0,
        errorRate: 0,
      },
    };
  }

  /**
   * Get component health
   */
  getComponentHealth(name: string): ComponentHealth | null {
    return this.lastResults.get(name) || null;
  }

  /**
   * Get uptime in seconds
   */
  getUptime(): number {
    return Math.floor((Date.now() - this.startTime) / 1000);
  }

  /**
   * Get formatted uptime
   */
  getFormattedUptime(): string {
    const seconds = this.getUptime();
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    parts.push(`${secs}s`);

    return parts.join(' ');
  }
}

/**
 * Create standard health checks
 */
export function createRedisHealthCheck(
  getClient: () => any
): HealthCheckFn {
  return async (): Promise<ComponentHealth> => {
    const client = getClient();
    if (!client) {
      return {
        name: 'redis',
        status: 'unhealthy',
        message: 'Redis client not initialized',
        lastCheck: new Date().toISOString(),
      };
    }

    try {
      await client.ping();
      return {
        name: 'redis',
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      };
    } catch (error) {
      return {
        name: 'redis',
        status: 'unhealthy',
        message: (error as Error).message,
        lastCheck: new Date().toISOString(),
      };
    }
  };
}

export function createGeminiHealthCheck(
  getActiveConnections: () => number
): HealthCheckFn {
  return async (): Promise<ComponentHealth> => {
    const connections = getActiveConnections();
    return {
      name: 'gemini',
      status: 'healthy',
      lastCheck: new Date().toISOString(),
      details: {
        activeConnections: connections,
      },
    };
  };
}

export function createTwilioHealthCheck(
  getActiveStreams: () => number
): HealthCheckFn {
  return async (): Promise<ComponentHealth> => {
    const streams = getActiveStreams();
    return {
      name: 'twilio',
      status: 'healthy',
      lastCheck: new Date().toISOString(),
      details: {
        activeStreams: streams,
      },
    };
  };
}

export function createMemoryHealthCheck(): HealthCheckFn {
  return async (): Promise<ComponentHealth> => {
    const usage = process.memoryUsage();
    const heapUsedMB = usage.heapUsed / (1024 * 1024);
    const heapTotalMB = usage.heapTotal / (1024 * 1024);
    const heapUsagePercent = (usage.heapUsed / usage.heapTotal) * 100;

    let status: HealthStatus = 'healthy';
    if (heapUsagePercent > 90) {
      status = 'unhealthy';
    } else if (heapUsagePercent > 80) {
      status = 'degraded';
    }

    return {
      name: 'memory',
      status,
      lastCheck: new Date().toISOString(),
      details: {
        heapUsedMB: heapUsedMB.toFixed(2),
        heapTotalMB: heapTotalMB.toFixed(2),
        heapUsagePercent: heapUsagePercent.toFixed(1),
        rssMB: (usage.rss / (1024 * 1024)).toFixed(2),
      },
    };
  };
}

export default HealthChecker;

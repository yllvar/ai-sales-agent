/**
 * Memory Manager
 * 
 * Manages memory usage for audio buffers and connection pooling
 */

import { EventEmitter } from 'events';

export interface MemoryStats {
  heapUsed: number;
  heapTotal: number;
  external: number;
  arrayBuffers: number;
  rss: number;
}

export interface BufferPoolConfig {
  maxBuffers: number;
  bufferSize: number;
  preAllocate: number;
  gcThreshold: number; // Percentage of heap to trigger cleanup
}

export interface ConnectionPoolConfig {
  maxConnections: number;
  minConnections: number;
  idleTimeout: number;
  acquireTimeout: number;
}

/**
 * Audio Buffer Pool for efficient memory reuse
 */
export class AudioBufferPool {
  private pool: ArrayBuffer[] = [];
  private inUse: Set<ArrayBuffer> = new Set();
  private config: BufferPoolConfig;

  constructor(config: Partial<BufferPoolConfig> = {}) {
    this.config = {
      maxBuffers: 100,
      bufferSize: 4096,
      preAllocate: 10,
      gcThreshold: 80,
      ...config,
    };

    // Pre-allocate buffers
    this.preAllocate();
  }

  private preAllocate(): void {
    for (let i = 0; i < this.config.preAllocate; i++) {
      this.pool.push(new ArrayBuffer(this.config.bufferSize));
    }
  }

  /**
   * Acquire a buffer from the pool
   */
  acquire(): ArrayBuffer {
    let buffer = this.pool.pop();

    if (!buffer) {
      if (this.inUse.size < this.config.maxBuffers) {
        buffer = new ArrayBuffer(this.config.bufferSize);
      } else {
        throw new Error('Buffer pool exhausted');
      }
    }

    this.inUse.add(buffer);
    return buffer;
  }

  /**
   * Release a buffer back to the pool
   */
  release(buffer: ArrayBuffer): void {
    if (this.inUse.has(buffer)) {
      this.inUse.delete(buffer);

      // Only keep buffer if pool isn't full
      if (this.pool.length < this.config.maxBuffers) {
        // Clear buffer before returning to pool
        new Uint8Array(buffer).fill(0);
        this.pool.push(buffer);
      }
    }
  }

  /**
   * Get pool statistics
   */
  getStats(): { available: number; inUse: number; total: number } {
    return {
      available: this.pool.length,
      inUse: this.inUse.size,
      total: this.pool.length + this.inUse.size,
    };
  }

  /**
   * Clear all buffers
   */
  clear(): void {
    this.pool = [];
    this.inUse.clear();
  }
}

/**
 * Connection Pool for Redis and WebSocket connections
 */
export class ConnectionPool<T> extends EventEmitter {
  private available: T[] = [];
  private inUse: Set<T> = new Set();
  private waiting: Array<{
    resolve: (conn: T) => void;
    reject: (err: Error) => void;
    timeout: NodeJS.Timeout;
  }> = [];
  private config: ConnectionPoolConfig;
  private createConnection: () => Promise<T>;
  private destroyConnection: (conn: T) => Promise<void>;

  constructor(
    config: Partial<ConnectionPoolConfig>,
    createFn: () => Promise<T>,
    destroyFn: (conn: T) => Promise<void>
  ) {
    super();
    this.config = {
      maxConnections: 10,
      minConnections: 2,
      idleTimeout: 30000,
      acquireTimeout: 5000,
      ...config,
    };
    this.createConnection = createFn;
    this.destroyConnection = destroyFn;
  }

  /**
   * Initialize the pool with minimum connections
   */
  async initialize(): Promise<void> {
    const promises: Promise<void>[] = [];
    for (let i = 0; i < this.config.minConnections; i++) {
      promises.push(this.addConnection());
    }
    await Promise.all(promises);
    console.log(`ConnectionPool: Initialized with ${this.available.length} connections`);
  }

  private async addConnection(): Promise<void> {
    try {
      const conn = await this.createConnection();
      this.available.push(conn);
    } catch (error) {
      console.error('ConnectionPool: Failed to create connection:', error);
    }
  }

  /**
   * Acquire a connection from the pool
   */
  async acquire(): Promise<T> {
    // Try to get an available connection
    if (this.available.length > 0) {
      const conn = this.available.pop()!;
      this.inUse.add(conn);
      return conn;
    }

    // Create new connection if under limit
    const totalConnections = this.available.length + this.inUse.size;
    if (totalConnections < this.config.maxConnections) {
      const conn = await this.createConnection();
      this.inUse.add(conn);
      return conn;
    }

    // Wait for a connection to become available
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        const index = this.waiting.findIndex(w => w.resolve === resolve);
        if (index !== -1) {
          this.waiting.splice(index, 1);
        }
        reject(new Error('Connection acquire timeout'));
      }, this.config.acquireTimeout);

      this.waiting.push({ resolve, reject, timeout });
    });
  }

  /**
   * Release a connection back to the pool
   */
  release(conn: T): void {
    if (!this.inUse.has(conn)) {
      return;
    }

    this.inUse.delete(conn);

    // If someone is waiting, give them the connection
    if (this.waiting.length > 0) {
      const waiter = this.waiting.shift()!;
      clearTimeout(waiter.timeout);
      this.inUse.add(conn);
      waiter.resolve(conn);
      return;
    }

    // Otherwise, return to pool
    this.available.push(conn);
  }

  /**
   * Get pool statistics
   */
  getStats(): { available: number; inUse: number; waiting: number } {
    return {
      available: this.available.length,
      inUse: this.inUse.size,
      waiting: this.waiting.length,
    };
  }

  /**
   * Drain the pool
   */
  async drain(): Promise<void> {
    // Reject all waiting requests
    for (const waiter of this.waiting) {
      clearTimeout(waiter.timeout);
      waiter.reject(new Error('Pool is draining'));
    }
    this.waiting = [];

    // Destroy all connections
    const destroyPromises: Promise<void>[] = [];

    for (const conn of this.available) {
      destroyPromises.push(this.destroyConnection(conn));
    }

    for (const conn of this.inUse) {
      destroyPromises.push(this.destroyConnection(conn));
    }

    await Promise.all(destroyPromises);

    this.available = [];
    this.inUse.clear();

    console.log('ConnectionPool: Drained');
  }
}

/**
 * Memory Manager for overall memory optimization
 */
export class MemoryManager extends EventEmitter {
  private audioBufferPool: AudioBufferPool;
  private gcInterval: NodeJS.Timeout | null = null;
  private readonly gcIntervalMs = 30000; // 30 seconds
  private readonly warningThreshold = 0.8; // 80% heap usage
  private readonly criticalThreshold = 0.9; // 90% heap usage

  constructor(bufferConfig?: Partial<BufferPoolConfig>) {
    super();
    this.audioBufferPool = new AudioBufferPool(bufferConfig);
  }

  /**
   * Start memory monitoring
   */
  startMonitoring(): void {
    if (this.gcInterval) {
      return;
    }

    this.gcInterval = setInterval(() => {
      this.checkMemory();
    }, this.gcIntervalMs);

    console.log('MemoryManager: Started monitoring');
  }

  /**
   * Stop memory monitoring
   */
  stopMonitoring(): void {
    if (this.gcInterval) {
      clearInterval(this.gcInterval);
      this.gcInterval = null;
      console.log('MemoryManager: Stopped monitoring');
    }
  }

  /**
   * Check memory usage and trigger cleanup if needed
   */
  private checkMemory(): void {
    const stats = this.getMemoryStats();
    const heapUsageRatio = stats.heapUsed / stats.heapTotal;

    // Ignore if heap used is less than 100MB to avoid noise in small containers
    if (stats.heapUsed < 100 * 1024 * 1024) {
      return;
    }

    if (heapUsageRatio >= this.criticalThreshold) {
      this.emit('memoryCritical', stats);
      this.forceGC();
    } else if (heapUsageRatio >= this.warningThreshold) {
      this.emit('memoryWarning', stats);
    }
  }

  /**
   * Get current memory statistics
   */
  getMemoryStats(): MemoryStats {
    const usage = process.memoryUsage();
    return {
      heapUsed: usage.heapUsed,
      heapTotal: usage.heapTotal,
      external: usage.external,
      arrayBuffers: usage.arrayBuffers,
      rss: usage.rss,
    };
  }

  /**
   * Get formatted memory stats
   */
  getFormattedStats(): Record<string, string> {
    const stats = this.getMemoryStats();
    const formatBytes = (bytes: number) => {
      const mb = bytes / (1024 * 1024);
      return `${mb.toFixed(2)} MB`;
    };

    return {
      heapUsed: formatBytes(stats.heapUsed),
      heapTotal: formatBytes(stats.heapTotal),
      external: formatBytes(stats.external),
      arrayBuffers: formatBytes(stats.arrayBuffers),
      rss: formatBytes(stats.rss),
      heapUsage: `${((stats.heapUsed / stats.heapTotal) * 100).toFixed(1)}%`,
    };
  }

  /**
   * Force garbage collection if available
   */
  forceGC(): void {
    if (global.gc) {
      console.log('MemoryManager: Forcing garbage collection');
      global.gc();
    }
  }

  /**
   * Acquire an audio buffer
   */
  acquireAudioBuffer(): ArrayBuffer {
    return this.audioBufferPool.acquire();
  }

  /**
   * Release an audio buffer
   */
  releaseAudioBuffer(buffer: ArrayBuffer): void {
    this.audioBufferPool.release(buffer);
  }

  /**
   * Get buffer pool stats
   */
  getBufferPoolStats(): { available: number; inUse: number; total: number } {
    return this.audioBufferPool.getStats();
  }

  /**
   * Clear all buffers
   */
  clearBuffers(): void {
    this.audioBufferPool.clear();
  }

  /**
   * Get health status
   */
  getHealthStatus(): { status: 'healthy' | 'warning' | 'critical'; details: Record<string, any> } {
    const stats = this.getMemoryStats();
    const heapUsageRatio = stats.heapUsed / stats.heapTotal;
    const bufferStats = this.getBufferPoolStats();

    let status: 'healthy' | 'warning' | 'critical' = 'healthy';
    if (heapUsageRatio >= this.criticalThreshold) {
      status = 'critical';
    } else if (heapUsageRatio >= this.warningThreshold) {
      status = 'warning';
    }

    return {
      status,
      details: {
        heapUsage: `${(heapUsageRatio * 100).toFixed(1)}%`,
        ...this.getFormattedStats(),
        bufferPool: bufferStats,
      },
    };
  }
}

export default MemoryManager;

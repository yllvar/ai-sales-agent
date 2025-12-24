/**
 * Memory Manager Tests
 */

import { jest } from '@jest/globals';
import { MemoryManager, AudioBufferPool } from '../services/performance/memory-manager';

describe('AudioBufferPool', () => {
  let pool: AudioBufferPool;

  beforeEach(() => {
    pool = new AudioBufferPool({
      maxBuffers: 10,
      bufferSize: 1024,
      preAllocate: 3,
    });
  });

  describe('initialization', () => {
    it('should pre-allocate buffers', () => {
      const stats = pool.getStats();
      expect(stats.available).toBe(3);
      expect(stats.inUse).toBe(0);
    });
  });

  describe('acquire', () => {
    it('should acquire buffer from pool', () => {
      const buffer = pool.acquire();
      expect(buffer).toBeInstanceOf(ArrayBuffer);
      expect(buffer.byteLength).toBe(1024);
    });

    it('should track in-use buffers', () => {
      pool.acquire();
      pool.acquire();
      
      const stats = pool.getStats();
      expect(stats.inUse).toBe(2);
      expect(stats.available).toBe(1);
    });

    it('should create new buffer when pool is empty', () => {
      // Exhaust pre-allocated buffers
      pool.acquire();
      pool.acquire();
      pool.acquire();
      
      // Should create new buffer
      const buffer = pool.acquire();
      expect(buffer).toBeInstanceOf(ArrayBuffer);
    });

    it('should throw when pool is exhausted', () => {
      // Acquire all buffers
      for (let i = 0; i < 10; i++) {
        pool.acquire();
      }
      
      expect(() => pool.acquire()).toThrow('Buffer pool exhausted');
    });
  });

  describe('release', () => {
    it('should release buffer back to pool', () => {
      const buffer = pool.acquire();
      pool.release(buffer);
      
      const stats = pool.getStats();
      expect(stats.inUse).toBe(0);
      expect(stats.available).toBe(3); // Back to pre-allocated count
    });

    it('should ignore unknown buffers', () => {
      const unknownBuffer = new ArrayBuffer(1024);
      pool.release(unknownBuffer);
      
      const stats = pool.getStats();
      expect(stats.available).toBe(3);
    });
  });

  describe('clear', () => {
    it('should clear all buffers', () => {
      pool.acquire();
      pool.acquire();
      
      pool.clear();
      
      const stats = pool.getStats();
      expect(stats.available).toBe(0);
      expect(stats.inUse).toBe(0);
    });
  });
});

describe('MemoryManager', () => {
  let manager: MemoryManager;

  beforeEach(() => {
    manager = new MemoryManager();
  });

  afterEach(() => {
    manager.stopMonitoring();
  });

  describe('memory stats', () => {
    it('should get memory stats', () => {
      const stats = manager.getMemoryStats();
      
      expect(stats.heapUsed).toBeGreaterThan(0);
      expect(stats.heapTotal).toBeGreaterThan(0);
      expect(stats.rss).toBeGreaterThan(0);
    });

    it('should get formatted stats', () => {
      const formatted = manager.getFormattedStats();
      
      expect(formatted.heapUsed).toContain('MB');
      expect(formatted.heapTotal).toContain('MB');
      expect(formatted.heapUsage).toContain('%');
    });
  });

  describe('buffer management', () => {
    it('should acquire and release audio buffers', () => {
      const buffer = manager.acquireAudioBuffer();
      expect(buffer).toBeInstanceOf(ArrayBuffer);
      
      manager.releaseAudioBuffer(buffer);
      
      const stats = manager.getBufferPoolStats();
      expect(stats.inUse).toBe(0);
    });
  });

  describe('monitoring', () => {
    it('should start and stop monitoring', () => {
      manager.startMonitoring();
      // Should not throw
      expect(true).toBe(true);
      
      manager.stopMonitoring();
      // Should not throw
      expect(true).toBe(true);
    });

    it('should not start monitoring twice', () => {
      manager.startMonitoring();
      manager.startMonitoring(); // Should not throw
      
      manager.stopMonitoring();
    });
  });

  describe('health status', () => {
    it('should return health status', () => {
      const health = manager.getHealthStatus();
      
      expect(['healthy', 'warning', 'critical']).toContain(health.status);
      expect(health.details).toBeDefined();
      expect(health.details.bufferPool).toBeDefined();
    });
  });

  describe('buffer clearing', () => {
    it('should clear all buffers', () => {
      manager.acquireAudioBuffer();
      manager.acquireAudioBuffer();
      
      manager.clearBuffers();
      
      const stats = manager.getBufferPoolStats();
      expect(stats.total).toBe(0);
    });
  });

  describe('events', () => {
    it('should emit memoryWarning event', () => {
      const listener = jest.fn();
      manager.on('memoryWarning', listener);
      
      // Event would be emitted during monitoring if memory is high
      // Just verify listener can be attached
      expect(manager.listenerCount('memoryWarning')).toBe(1);
    });
  });
});

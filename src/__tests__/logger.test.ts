/**
 * Logger Tests
 */

import { jest } from '@jest/globals';
import { Logger, ChildLogger } from '../services/logging/logger';

describe('Logger', () => {
  let logger: Logger;
  let consoleSpy: {
    log: jest.SpiedFunction<typeof console.log>;
    warn: jest.SpiedFunction<typeof console.warn>;
    error: jest.SpiedFunction<typeof console.error>;
  };

  beforeEach(() => {
    logger = new Logger({ level: 'debug', pretty: false });
    consoleSpy = {
      log: jest.spyOn(console, 'log').mockImplementation(() => {}),
      warn: jest.spyOn(console, 'warn').mockImplementation(() => {}),
      error: jest.spyOn(console, 'error').mockImplementation(() => {}),
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('initialization', () => {
    it('should create logger with default config', () => {
      const defaultLogger = new Logger();
      const config = defaultLogger.getConfig();
      
      expect(config.level).toBeDefined();
      expect(config.includeTimestamp).toBe(true);
    });

    it('should accept custom config', () => {
      const customLogger = new Logger({ level: 'error', pretty: true });
      const config = customLogger.getConfig();
      
      expect(config.level).toBe('error');
      expect(config.pretty).toBe(true);
    });
  });

  describe('log levels', () => {
    it('should log debug messages', () => {
      logger.debug('Debug message');
      expect(consoleSpy.log).toHaveBeenCalled();
    });

    it('should log info messages', () => {
      logger.info('Info message');
      expect(consoleSpy.log).toHaveBeenCalled();
    });

    it('should log warn messages', () => {
      logger.warn('Warning message');
      expect(consoleSpy.warn).toHaveBeenCalled();
    });

    it('should log error messages', () => {
      logger.error('Error message', new Error('Test error'));
      expect(consoleSpy.error).toHaveBeenCalled();
    });

    it('should log fatal messages', () => {
      logger.fatal('Fatal message', new Error('Fatal error'));
      expect(consoleSpy.error).toHaveBeenCalled();
    });
  });

  describe('log level filtering', () => {
    it('should not log debug when level is info', () => {
      logger.setConfig({ level: 'info' });
      logger.debug('Debug message');
      expect(consoleSpy.log).not.toHaveBeenCalled();
    });

    it('should log error when level is info', () => {
      logger.setConfig({ level: 'info' });
      logger.error('Error message');
      expect(consoleSpy.error).toHaveBeenCalled();
    });
  });

  describe('context logging', () => {
    it('should include context in log', () => {
      logger.info('Message with context', { key: 'value' });
      expect(consoleSpy.log).toHaveBeenCalled();
      
      const logCall = consoleSpy.log.mock.calls[0][0] as string;
      expect(logCall).toContain('key');
    });

    it('should include callSid in log', () => {
      logger.info('Call message', { callSid: 'CA123' });
      expect(consoleSpy.log).toHaveBeenCalled();
      
      const logCall = consoleSpy.log.mock.calls[0][0] as string;
      expect(logCall).toContain('CA123');
    });
  });

  describe('redaction', () => {
    it('should redact sensitive fields', () => {
      logger.info('Sensitive data', { password: 'secret123', user: 'john' });
      
      const logCall = consoleSpy.log.mock.calls[0][0] as string;
      expect(logCall).not.toContain('secret123');
      expect(logCall).toContain('[REDACTED]');
    });
  });

  describe('specialized logging methods', () => {
    it('should log call start', () => {
      logger.callStart('CA123', '+1234567890', '+0987654321');
      expect(consoleSpy.log).toHaveBeenCalled();
    });

    it('should log call end', () => {
      logger.callEnd('CA123', 120000);
      expect(consoleSpy.log).toHaveBeenCalled();
    });

    it('should log tool execution', () => {
      logger.toolExecution('CA123', 'get_pricing_info', 50, true);
      expect(consoleSpy.log).toHaveBeenCalled();
    });

    it('should log latency', () => {
      logger.latency('CA123', 'ttfb', 150);
      expect(consoleSpy.log).toHaveBeenCalled();
    });

    it('should log API request', () => {
      logger.apiRequest('POST', '/webhook/voice', 200, 45);
      expect(consoleSpy.log).toHaveBeenCalled();
    });
  });

  describe('child logger', () => {
    it('should create child logger with context', () => {
      const child = logger.child({ callSid: 'CA123' });
      expect(child).toBeInstanceOf(ChildLogger);
    });

    it('should merge context in child logger', () => {
      const child = logger.child({ callSid: 'CA123' });
      child.info('Child message', { extra: 'data' });
      
      const logCall = consoleSpy.log.mock.calls[0][0] as string;
      expect(logCall).toContain('CA123');
      expect(logCall).toContain('extra');
    });
  });

  describe('singleton', () => {
    it('should return same instance', () => {
      const instance1 = Logger.getInstance();
      const instance2 = Logger.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('pretty printing', () => {
    it('should format pretty output', () => {
      const prettyLogger = new Logger({ level: 'debug', pretty: true });
      prettyLogger.info('Pretty message', { key: 'value' });
      
      expect(consoleSpy.log).toHaveBeenCalled();
    });
  });
});

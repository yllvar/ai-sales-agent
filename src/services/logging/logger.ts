/**
 * Structured Logger
 * 
 * JSON-based structured logging with error tracking and performance metrics
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, any>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  callSid?: string;
  duration?: number;
  traceId?: string;
}

export interface LoggerConfig {
  level: LogLevel;
  pretty: boolean;
  includeTimestamp: boolean;
  includeStack: boolean;
  redactFields: string[];
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  fatal: 4,
};

export class Logger {
  private config: LoggerConfig;
  private static instance: Logger | null = null;

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = {
      level: (process.env.LOG_LEVEL as LogLevel) || 'info',
      pretty: process.env.NODE_ENV !== 'production',
      includeTimestamp: true,
      includeStack: true,
      redactFields: ['password', 'token', 'apiKey', 'secret', 'authorization'],
      ...config,
    };
  }

  /**
   * Get singleton instance
   */
  static getInstance(config?: Partial<LoggerConfig>): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger(config);
    }
    return Logger.instance;
  }

  /**
   * Check if level should be logged
   */
  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[this.config.level];
  }

  /**
   * Redact sensitive fields
   */
  private redact(obj: Record<string, any>): Record<string, any> {
    const redacted = { ...obj };
    for (const field of this.config.redactFields) {
      if (field in redacted) {
        redacted[field] = '[REDACTED]';
      }
    }
    return redacted;
  }

  /**
   * Format log entry
   */
  private format(entry: LogEntry): string {
    const redactedEntry = {
      ...entry,
      context: entry.context ? this.redact(entry.context) : undefined,
    };

    if (this.config.pretty) {
      const levelColors: Record<LogLevel, string> = {
        debug: '\x1b[36m', // Cyan
        info: '\x1b[32m',  // Green
        warn: '\x1b[33m',  // Yellow
        error: '\x1b[31m', // Red
        fatal: '\x1b[35m', // Magenta
      };
      const reset = '\x1b[0m';
      const color = levelColors[entry.level];
      
      let output = `${color}[${entry.level.toUpperCase()}]${reset} ${entry.message}`;
      
      if (entry.callSid) {
        output += ` (${entry.callSid})`;
      }
      
      if (entry.duration !== undefined) {
        output += ` [${entry.duration}ms]`;
      }
      
      if (entry.context && Object.keys(entry.context).length > 0) {
        output += `\n  ${JSON.stringify(this.redact(entry.context), null, 2).replace(/\n/g, '\n  ')}`;
      }
      
      if (entry.error) {
        output += `\n  Error: ${entry.error.message}`;
        if (this.config.includeStack && entry.error.stack) {
          output += `\n  ${entry.error.stack.replace(/\n/g, '\n  ')}`;
        }
      }
      
      return output;
    }

    return JSON.stringify(redactedEntry);
  }

  /**
   * Create log entry
   */
  private createEntry(
    level: LogLevel,
    message: string,
    context?: Record<string, any>,
    error?: Error
  ): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
    };

    if (context) {
      entry.context = context;
      if (context.callSid) {
        entry.callSid = context.callSid;
      }
      if (context.duration !== undefined) {
        entry.duration = context.duration;
      }
      if (context.traceId) {
        entry.traceId = context.traceId;
      }
    }

    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: this.config.includeStack ? error.stack : undefined,
      };
    }

    return entry;
  }

  /**
   * Log at specified level
   */
  private log(level: LogLevel, message: string, context?: Record<string, any>, error?: Error): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const entry = this.createEntry(level, message, context, error);
    const formatted = this.format(entry);

    switch (level) {
      case 'debug':
      case 'info':
        console.log(formatted);
        break;
      case 'warn':
        console.warn(formatted);
        break;
      case 'error':
      case 'fatal':
        console.error(formatted);
        break;
    }
  }

  /**
   * Debug level logging
   */
  debug(message: string, context?: Record<string, any>): void {
    this.log('debug', message, context);
  }

  /**
   * Info level logging
   */
  info(message: string, context?: Record<string, any>): void {
    this.log('info', message, context);
  }

  /**
   * Warning level logging
   */
  warn(message: string, context?: Record<string, any>): void {
    this.log('warn', message, context);
  }

  /**
   * Error level logging
   */
  error(message: string, error?: Error, context?: Record<string, any>): void {
    this.log('error', message, context, error);
  }

  /**
   * Fatal level logging
   */
  fatal(message: string, error?: Error, context?: Record<string, any>): void {
    this.log('fatal', message, context, error);
  }

  /**
   * Create a child logger with additional context
   */
  child(context: Record<string, any>): ChildLogger {
    return new ChildLogger(this, context);
  }

  /**
   * Log call start
   */
  callStart(callSid: string, from: string, to: string): void {
    this.info('Call started', { callSid, from, to, event: 'call_start' });
  }

  /**
   * Log call end
   */
  callEnd(callSid: string, duration: number, metrics?: Record<string, any>): void {
    this.info('Call ended', { callSid, duration, event: 'call_end', ...metrics });
  }

  /**
   * Log tool execution
   */
  toolExecution(callSid: string, toolName: string, duration: number, success: boolean): void {
    this.info('Tool executed', {
      callSid,
      toolName,
      duration,
      success,
      event: 'tool_execution',
    });
  }

  /**
   * Log latency measurement
   */
  latency(callSid: string, type: string, value: number): void {
    this.debug('Latency recorded', {
      callSid,
      type,
      value,
      event: 'latency',
    });
  }

  /**
   * Log API request
   */
  apiRequest(method: string, path: string, statusCode: number, duration: number): void {
    this.info('API request', {
      method,
      path,
      statusCode,
      duration,
      event: 'api_request',
    });
  }

  /**
   * Update configuration
   */
  setConfig(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): LoggerConfig {
    return { ...this.config };
  }
}

/**
 * Child logger with inherited context
 */
export class ChildLogger {
  private parent: Logger;
  private context: Record<string, any>;

  constructor(parent: Logger, context: Record<string, any>) {
    this.parent = parent;
    this.context = context;
  }

  private mergeContext(additionalContext?: Record<string, any>): Record<string, any> {
    return { ...this.context, ...additionalContext };
  }

  debug(message: string, context?: Record<string, any>): void {
    this.parent.debug(message, this.mergeContext(context));
  }

  info(message: string, context?: Record<string, any>): void {
    this.parent.info(message, this.mergeContext(context));
  }

  warn(message: string, context?: Record<string, any>): void {
    this.parent.warn(message, this.mergeContext(context));
  }

  error(message: string, error?: Error, context?: Record<string, any>): void {
    this.parent.error(message, error, this.mergeContext(context));
  }

  fatal(message: string, error?: Error, context?: Record<string, any>): void {
    this.parent.fatal(message, error, this.mergeContext(context));
  }
}

// Export singleton instance
export const logger = Logger.getInstance();

export default Logger;

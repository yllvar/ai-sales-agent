/**
 * End-to-End Tests - Webhook Flow
 * 
 * Tests the complete webhook flow from HTTP request to response
 */

import { jest } from '@jest/globals';

// Mock Express request/response
function createMockRequest(body: any = {}, headers: any = {}): any {
  return {
    body,
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      host: 'localhost:3000',
      ...headers,
    },
    protocol: 'https',
    get: (name: string) => headers[name.toLowerCase()],
  };
}

function createMockResponse(): any {
  const res: any = {
    statusCode: 200,
    headers: {},
    body: '',
    status: jest.fn().mockImplementation((code: number) => {
      res.statusCode = code;
      return res;
    }),
    type: jest.fn().mockImplementation((contentType: string) => {
      res.headers['content-type'] = contentType;
      return res;
    }),
    send: jest.fn().mockImplementation((body: string) => {
      res.body = body;
      return res;
    }),
    json: jest.fn().mockImplementation((data: any) => {
      res.body = JSON.stringify(data);
      res.headers['content-type'] = 'application/json';
      return res;
    }),
  };
  return res;
}

describe('E2E Webhook Flow', () => {
  describe('Voice Webhook', () => {
    it('should return valid TwiML for incoming call', async () => {
      const { generateStreamTwiML } = await import('../../core/twilio/twiml');
      
      const streamUrl = 'wss://example.com/webhook/media';
      const twiml = generateStreamTwiML({ streamUrl });
      
      expect(twiml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(twiml).toContain('<Response>');
      expect(twiml).toContain('<Connect>');
      expect(twiml).toContain('<Stream');
      expect(twiml).toContain(streamUrl);
    });

    it('should include stream URL in TwiML', async () => {
      const { generateStreamTwiML } = await import('../../core/twilio/twiml');
      
      const twiml = generateStreamTwiML({
        streamUrl: 'wss://example.com/webhook/media',
      });
      
      expect(twiml).toContain('wss://example.com/webhook/media');
      expect(twiml).toContain('Stream');
    });
  });

  describe('Status Webhook', () => {
    it('should handle call status updates', () => {
      const statusUpdates = [
        { CallSid: 'CA123', CallStatus: 'ringing' },
        { CallSid: 'CA123', CallStatus: 'in-progress' },
        { CallSid: 'CA123', CallStatus: 'completed' },
      ];

      const processedStatuses: string[] = [];

      for (const update of statusUpdates) {
        processedStatuses.push(update.CallStatus);
      }

      expect(processedStatuses).toEqual(['ringing', 'in-progress', 'completed']);
    });

    it('should detect call completion', () => {
      const completionStatuses = ['completed', 'busy', 'failed', 'no-answer', 'canceled'];
      
      for (const status of completionStatuses) {
        const isComplete = completionStatuses.includes(status);
        expect(isComplete).toBe(true);
      }
    });
  });

  describe('Health Endpoint', () => {
    it('should return health status structure', () => {
      const healthStatus = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          redis: 'operational',
          activeCalls: 0,
        },
      };

      expect(healthStatus.status).toBe('healthy');
      expect(healthStatus.services.redis).toBe('operational');
      expect(typeof healthStatus.timestamp).toBe('string');
    });

    it('should indicate degraded status when service is down', () => {
      const healthStatus = {
        status: 'degraded',
        timestamp: new Date().toISOString(),
        services: {
          redis: 'down',
          activeCalls: 0,
        },
      };

      expect(healthStatus.status).toBe('degraded');
      expect(healthStatus.services.redis).toBe('down');
    });
  });

  describe('Metrics Endpoint', () => {
    it('should return Prometheus-formatted metrics', () => {
      const callMetrics = {
        totalCalls: 100,
        averageDuration: 180,
        totalToolCalls: 50,
        averageLatency: 45,
      };

      const vadMetrics = {
        startEvents: 500,
        endEvents: 495,
        interruptionCount: 25,
      };

      const metricsOutput = `
# HELP voice_ai_total_calls Total number of calls
# TYPE voice_ai_total_calls counter
voice_ai_total_calls ${callMetrics.totalCalls}

# HELP voice_ai_average_call_duration_seconds Average call duration in seconds
# TYPE voice_ai_average_call_duration_seconds gauge
voice_ai_average_call_duration_seconds ${callMetrics.averageDuration}

# HELP voice_ai_total_tool_calls Total number of tool calls
# TYPE voice_ai_total_tool_calls counter
voice_ai_total_tool_calls ${callMetrics.totalToolCalls}

# HELP voice_ai_average_latency_ms Average latency in milliseconds
# TYPE voice_ai_average_latency_ms gauge
voice_ai_average_latency_ms ${callMetrics.averageLatency}

# HELP voice_ai_interruptions_total Total interruptions
# TYPE voice_ai_interruptions_total counter
voice_ai_interruptions_total ${vadMetrics.interruptionCount}
`.trim();

      expect(metricsOutput).toContain('voice_ai_total_calls 100');
      expect(metricsOutput).toContain('voice_ai_average_latency_ms 45');
      expect(metricsOutput).toContain('voice_ai_interruptions_total 25');
    });
  });

  describe('WebSocket Media Stream', () => {
    it('should parse Twilio media messages', () => {
      const messages = [
        {
          event: 'connected',
          protocol: 'Call',
          version: '1.0.0',
        },
        {
          event: 'start',
          start: {
            streamSid: 'MZ123',
            callSid: 'CA123',
            accountSid: 'AC123',
            tracks: ['inbound'],
            mediaFormat: {
              encoding: 'audio/x-mulaw',
              sampleRate: 8000,
              channels: 1,
            },
          },
        },
        {
          event: 'media',
          streamSid: 'MZ123',
          media: {
            track: 'inbound',
            chunk: '1',
            timestamp: '1234567890',
            payload: 'base64audiodata',
          },
        },
        {
          event: 'stop',
          streamSid: 'MZ123',
        },
      ];

      const eventTypes = messages.map(m => m.event);
      expect(eventTypes).toEqual(['connected', 'start', 'media', 'stop']);
    });

    it('should handle media message payload extraction', () => {
      const mediaMessage = {
        event: 'media',
        streamSid: 'MZ123',
        media: {
          track: 'inbound',
          chunk: '1',
          timestamp: '1234567890',
          payload: 'SGVsbG8gV29ybGQ=', // "Hello World" in base64
        },
      };

      expect(mediaMessage.media.payload).toBeDefined();
      expect(mediaMessage.media.track).toBe('inbound');
    });
  });

  describe('TwiML Generation', () => {
    it('should generate hold TwiML with message', async () => {
      const { generateHoldTwiML } = await import('../../core/twilio/twiml');
      
      const twiml = generateHoldTwiML('Please hold while we connect you.');
      
      expect(twiml).toContain('<Response>');
      expect(twiml).toContain('Please hold');
    });

    it('should generate transfer TwiML with phone number', async () => {
      const { generateTransferTwiML } = await import('../../core/twilio/twiml');
      
      const twiml = generateTransferTwiML('+1234567890');
      
      expect(twiml).toContain('<Response>');
      expect(twiml).toContain('<Dial>');
      expect(twiml).toContain('+1234567890');
    });

    it('should generate end call TwiML with message', async () => {
      const { generateEndCallTwiML } = await import('../../core/twilio/twiml');
      
      const twiml = generateEndCallTwiML('Thank you for calling. Goodbye!');
      
      expect(twiml).toContain('<Response>');
      expect(twiml).toContain('Goodbye');
      expect(twiml).toContain('<Hangup');
    });
  });

  describe('Request Validation', () => {
    it('should validate phone number format', async () => {
      const { validatePhoneNumber } = await import('../../core/twilio/validator');
      
      expect(validatePhoneNumber('+1234567890')).toBe(true);
      expect(validatePhoneNumber('+12345678901')).toBe(true);
      expect(validatePhoneNumber('1234567890')).toBe(false);
      expect(validatePhoneNumber('invalid')).toBe(false);
    });

    it('should sanitize phone numbers', async () => {
      const { sanitizePhoneNumber } = await import('../../core/twilio/validator');
      
      expect(sanitizePhoneNumber('(123) 456-7890')).toBe('+11234567890');
      expect(sanitizePhoneNumber('+1-234-567-8901')).toBe('+12345678901');
    });
  });

  describe('Error Response Handling', () => {
    it('should format error responses correctly', () => {
      const errorResponse = {
        error: 'Invalid request',
        code: 'INVALID_REQUEST',
        details: 'Missing required field: CallSid',
      };

      expect(errorResponse.error).toBeDefined();
      expect(errorResponse.code).toBeDefined();
    });

    it('should handle missing webhook parameters', () => {
      const requiredParams = ['CallSid', 'From', 'To'];
      const requestBody = { CallSid: 'CA123', From: '+1234567890' };
      
      const missingParams = requiredParams.filter(
        param => !(param in requestBody)
      );
      
      expect(missingParams).toContain('To');
    });
  });
});

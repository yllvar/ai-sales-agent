/**
 * Tool Functions Unit Tests
 * 
 * Tests all sales function declarations and their handlers
 */

import { jest } from '@jest/globals';
import { ToolExecutor, determineSchedulingStrategy } from '../services/tools/executor';
import { salesFunctions } from '../services/tools/functions';

describe('Sales Functions', () => {
  describe('Function Declarations', () => {
    it('should have all required functions defined', () => {
      const requiredFunctions = [
        'check_product_availability',
        'schedule_appointment',
        'get_pricing_info',
        'send_follow_up_email',
        'update_crm_record',
        'get_lead_history',
        'qualify_lead',
        'transfer_to_human',
        'check_calendar_availability',
        'send_sms',
        'get_product_details',
        'create_quote',
      ];

      const functionNames = salesFunctions.map(f => f.name);
      
      for (const required of requiredFunctions) {
        expect(functionNames).toContain(required);
      }
    });

    it('should have valid parameter schemas for all functions', () => {
      for (const func of salesFunctions) {
        expect(func.name).toBeDefined();
        expect(func.description).toBeDefined();
        expect(func.parameters).toBeDefined();
        expect(func.parameters.type).toBe('object');
        expect(func.parameters.properties).toBeDefined();
        expect(Array.isArray(func.parameters.required)).toBe(true);
      }
    });

    it('should mark background functions with NON_BLOCKING behavior', () => {
      const backgroundFunctions = ['send_follow_up_email', 'update_crm_record', 'send_sms'];
      
      for (const funcName of backgroundFunctions) {
        const func = salesFunctions.find(f => f.name === funcName);
        expect(func?.behavior).toBe('NON_BLOCKING');
      }
    });
  });

  describe('Scheduling Strategy', () => {
    it('should return INTERRUPT for immediate functions', () => {
      const immediateFunctions = [
        'check_product_availability',
        'get_pricing_info',
        'get_lead_history',
        'check_calendar_availability',
        'get_product_details',
        'transfer_to_human',
      ];

      for (const funcName of immediateFunctions) {
        expect(determineSchedulingStrategy(funcName)).toBe('INTERRUPT');
      }
    });

    it('should return WHEN_IDLE for background functions', () => {
      const backgroundFunctions = [
        'send_follow_up_email',
        'update_crm_record',
        'send_sms',
        'create_quote',
      ];

      for (const funcName of backgroundFunctions) {
        expect(determineSchedulingStrategy(funcName)).toBe('WHEN_IDLE');
      }
    });

    it('should return SILENT for unknown functions', () => {
      expect(determineSchedulingStrategy('unknown_function')).toBe('SILENT');
    });
  });
});

describe('Tool Executor with All Handlers', () => {
  let executor: ToolExecutor;

  beforeEach(() => {
    executor = new ToolExecutor();
    executor.registerMockHandlers();
  });

  describe('check_product_availability', () => {
    it('should return availability status', async () => {
      const result = await executor.execute({
        id: 'call-1',
        name: 'check_product_availability',
        args: { product_id: 'PROD-123', quantity: 5 },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).available).toBe(true);
      expect((result.response.result as any).product_id).toBe('PROD-123');
    });
  });

  describe('schedule_appointment', () => {
    it('should create appointment', async () => {
      const result = await executor.execute({
        id: 'call-2',
        name: 'schedule_appointment',
        args: {
          prospect_name: 'John Doe',
          preferred_date: '2025-01-15',
          preferred_time: '10:00',
          contact_method: 'video',
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).success).toBe(true);
      expect((result.response.result as any).appointment_id).toBeDefined();
    });
  });

  describe('get_pricing_info', () => {
    it('should return pricing for multiple products', async () => {
      const result = await executor.execute({
        id: 'call-3',
        name: 'get_pricing_info',
        args: { product_ids: ['PROD-1', 'PROD-2', 'PROD-3'] },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).prices.length).toBe(3);
    });
  });

  describe('send_follow_up_email', () => {
    it('should send email', async () => {
      const result = await executor.execute({
        id: 'call-4',
        name: 'send_follow_up_email',
        args: {
          prospect_email: 'test@example.com',
          email_content: 'Thank you for your interest!',
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).sent).toBe(true);
    });
  });

  describe('update_crm_record', () => {
    it('should update CRM', async () => {
      const result = await executor.execute({
        id: 'call-5',
        name: 'update_crm_record',
        args: {
          prospect_id: 'LEAD-123',
          interaction_summary: 'Discussed pricing options',
          next_steps: 'Schedule demo',
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).updated).toBe(true);
    });
  });

  describe('get_lead_history', () => {
    it('should return lead history', async () => {
      const result = await executor.execute({
        id: 'call-6',
        name: 'get_lead_history',
        args: { phone_number: '+1234567890' },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).phone_number).toBe('+1234567890');
    });
  });

  describe('qualify_lead', () => {
    it('should qualify lead', async () => {
      const result = await executor.execute({
        id: 'call-7',
        name: 'qualify_lead',
        args: {
          lead_id: 'LEAD-123',
          budget: 'high',
          timeline: 'immediate',
          decision_maker: true,
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).qualified).toBe(true);
      expect((result.response.result as any).score).toBeGreaterThan(0);
    });
  });

  describe('transfer_to_human', () => {
    it('should initiate transfer', async () => {
      const result = await executor.execute({
        id: 'call-8',
        name: 'transfer_to_human',
        args: {
          reason: 'Complex technical question',
          department: 'technical',
          priority: 'high',
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).success).toBe(true);
      expect((result.response.result as any).transfer_id).toBeDefined();
    });
  });

  describe('check_calendar_availability', () => {
    it('should return available slots', async () => {
      const result = await executor.execute({
        id: 'call-9',
        name: 'check_calendar_availability',
        args: {
          date: '2025-01-15',
          duration_minutes: 30,
          timezone: 'America/New_York',
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).available_slots).toBeDefined();
      expect(Array.isArray((result.response.result as any).available_slots)).toBe(true);
    });
  });

  describe('send_sms', () => {
    it('should send SMS', async () => {
      const result = await executor.execute({
        id: 'call-10',
        name: 'send_sms',
        args: {
          phone_number: '+1234567890',
          message: 'Thank you for your interest!',
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).sent).toBe(true);
      expect((result.response.result as any).message_id).toBeDefined();
    });
  });

  describe('get_product_details', () => {
    it('should return product details', async () => {
      const result = await executor.execute({
        id: 'call-11',
        name: 'get_product_details',
        args: {
          product_id: 'PROD-123',
          include_specs: true,
          include_reviews: true,
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).name).toBeDefined();
      expect((result.response.result as any).specs).toBeDefined();
      expect((result.response.result as any).reviews).toBeDefined();
    });

    it('should exclude specs and reviews when not requested', async () => {
      const result = await executor.execute({
        id: 'call-12',
        name: 'get_product_details',
        args: {
          product_id: 'PROD-123',
          include_specs: false,
          include_reviews: false,
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).specs).toBeUndefined();
      expect((result.response.result as any).reviews).toBeUndefined();
    });
  });

  describe('create_quote', () => {
    it('should create quote with items', async () => {
      const result = await executor.execute({
        id: 'call-13',
        name: 'create_quote',
        args: {
          prospect_name: 'John Doe',
          prospect_email: 'john@example.com',
          items: [
            { product_id: 'PROD-1', quantity: 2 },
            { product_id: 'PROD-2', quantity: 1 },
          ],
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).quote_id).toBeDefined();
      expect((result.response.result as any).items.length).toBe(2);
      expect((result.response.result as any).total).toBeGreaterThan(0);
    });

    it('should apply discount when code provided', async () => {
      const result = await executor.execute({
        id: 'call-14',
        name: 'create_quote',
        args: {
          prospect_name: 'John Doe',
          prospect_email: 'john@example.com',
          items: [{ product_id: 'PROD-1', quantity: 1 }],
          discount_code: 'SAVE10',
        },
      });

      expect(result.response.result).toBeDefined();
      expect((result.response.result as any).discount).toBeGreaterThan(0);
      expect((result.response.result as any).total).toBeLessThan((result.response.result as any).subtotal);
    });
  });

  describe('Error Handling', () => {
    it('should handle unknown function gracefully', async () => {
      const result = await executor.execute({
        id: 'call-error',
        name: 'unknown_function',
        args: {},
      });

      expect(result.response.error).toBeDefined();
      expect(result.response.error).toContain('Unknown function');
    });

    it('should handle execution errors', async () => {
      // Register a handler that throws
      executor.registerHandler('failing_function', async () => {
        throw new Error('Intentional failure');
      });

      const result = await executor.execute({
        id: 'call-fail',
        name: 'failing_function',
        args: {},
      });

      expect(result.response.error).toBeDefined();
      expect(result.response.error).toContain('Intentional failure');
    });
  });

  describe('Batch Execution', () => {
    it('should execute multiple function calls', async () => {
      const calls = [
        { id: 'batch-1', name: 'get_pricing_info', args: { product_ids: ['P1'] } },
        { id: 'batch-2', name: 'check_product_availability', args: { product_id: 'P1' } },
        { id: 'batch-3', name: 'get_lead_history', args: { phone_number: '+1234567890' } },
      ];

      const results = await executor.executeAll(calls);

      expect(results.length).toBe(3);
      for (const result of results) {
        expect(result.response.result).toBeDefined();
      }
    });
  });
});

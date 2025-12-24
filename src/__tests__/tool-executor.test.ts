/**
 * Tool Executor Unit Tests
 */

import { jest } from '@jest/globals';
import { ToolExecutor, determineSchedulingStrategy } from '../services/tools/executor';
import { FunctionCall } from '../types';

describe('ToolExecutor', () => {
  let executor: ToolExecutor;

  beforeEach(() => {
    executor = new ToolExecutor();
  });

  describe('determineSchedulingStrategy', () => {
    it('should return INTERRUPT for immediate functions', () => {
      expect(determineSchedulingStrategy('check_product_availability')).toBe('INTERRUPT');
      expect(determineSchedulingStrategy('get_pricing_info')).toBe('INTERRUPT');
      expect(determineSchedulingStrategy('get_lead_history')).toBe('INTERRUPT');
    });

    it('should return WHEN_IDLE for background functions', () => {
      expect(determineSchedulingStrategy('send_follow_up_email')).toBe('WHEN_IDLE');
      expect(determineSchedulingStrategy('update_crm_record')).toBe('WHEN_IDLE');
    });

    it('should return SILENT for unknown functions', () => {
      expect(determineSchedulingStrategy('unknown_function')).toBe('SILENT');
    });
  });

  describe('registerHandler', () => {
    it('should register and execute a custom handler', async () => {
      const mockHandler = jest.fn<() => Promise<{ success: boolean }>>().mockResolvedValue({ success: true });
      
      executor.registerHandler('custom_function', mockHandler);
      
      const functionCall: FunctionCall = {
        id: 'call-1',
        name: 'custom_function',
        args: { param1: 'value1' },
      };
      
      const response = await executor.execute(functionCall);
      
      expect(mockHandler).toHaveBeenCalledWith({ param1: 'value1' });
      expect(response.response.result).toEqual({ success: true });
    });
  });

  describe('execute', () => {
    it('should return error for unknown function', async () => {
      const functionCall: FunctionCall = {
        id: 'call-1',
        name: 'unknown_function',
        args: {},
      };
      
      const response = await executor.execute(functionCall);
      
      expect(response.id).toBe('call-1');
      expect(response.name).toBe('unknown_function');
      expect(response.response.error).toContain('Unknown function');
      expect(response.response.scheduling).toBe('SILENT');
    });

    it('should handle handler errors gracefully', async () => {
      executor.registerHandler('failing_function', async () => {
        throw new Error('Handler failed');
      });
      
      const functionCall: FunctionCall = {
        id: 'call-1',
        name: 'failing_function',
        args: {},
      };
      
      const response = await executor.execute(functionCall);
      
      expect(response.response.error).toBe('Handler failed');
      expect(response.response.scheduling).toBe('SILENT');
    });
  });

  describe('executeAll', () => {
    it('should execute multiple function calls in parallel', async () => {
      executor.registerHandler('func1', async () => ({ result: 1 }));
      executor.registerHandler('func2', async () => ({ result: 2 }));
      
      const functionCalls: FunctionCall[] = [
        { id: 'call-1', name: 'func1', args: {} },
        { id: 'call-2', name: 'func2', args: {} },
      ];
      
      const responses = await executor.executeAll(functionCalls);
      
      expect(responses.length).toBe(2);
      expect(responses[0].response.result).toEqual({ result: 1 });
      expect(responses[1].response.result).toEqual({ result: 2 });
    });
  });

  describe('mock handlers', () => {
    beforeEach(() => {
      executor.registerMockHandlers();
    });

    it('should handle check_product_availability', async () => {
      const functionCall: FunctionCall = {
        id: 'call-1',
        name: 'check_product_availability',
        args: { product_id: 'PROD-123', quantity: 5 },
      };
      
      const response = await executor.execute(functionCall);
      
      expect(response.response.result).toEqual({
        available: true,
        quantity: 5,
        product_id: 'PROD-123',
      });
      expect(response.response.scheduling).toBe('INTERRUPT');
    });

    it('should handle get_pricing_info', async () => {
      const functionCall: FunctionCall = {
        id: 'call-1',
        name: 'get_pricing_info',
        args: { product_ids: ['PROD-1', 'PROD-2'] },
      };
      
      const response = await executor.execute(functionCall);
      
      const result = response.response.result as any;
      expect(result.prices).toHaveLength(2);
      expect(result.prices[0].product_id).toBe('PROD-1');
    });

    it('should handle schedule_appointment', async () => {
      const functionCall: FunctionCall = {
        id: 'call-1',
        name: 'schedule_appointment',
        args: {
          prospect_name: 'John Doe',
          preferred_date: '2025-01-15',
          preferred_time: '14:00',
        },
      };
      
      const response = await executor.execute(functionCall);
      
      const result = response.response.result as any;
      expect(result.success).toBe(true);
      expect(result.appointment_id).toMatch(/^APT-/);
    });

    it('should handle get_lead_history', async () => {
      const functionCall: FunctionCall = {
        id: 'call-1',
        name: 'get_lead_history',
        args: { phone_number: '+1234567890' },
      };
      
      const response = await executor.execute(functionCall);
      
      const result = response.response.result as any;
      expect(result.phone_number).toBe('+1234567890');
      expect(result.interactions).toEqual([]);
    });

    it('should handle qualify_lead', async () => {
      const functionCall: FunctionCall = {
        id: 'call-1',
        name: 'qualify_lead',
        args: { lead_id: 'LEAD-123' },
      };
      
      const response = await executor.execute(functionCall);
      
      const result = response.response.result as any;
      expect(result.lead_id).toBe('LEAD-123');
      expect(result.qualified).toBe(true);
    });
  });
});

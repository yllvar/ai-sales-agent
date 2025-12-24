/**
 * Voice AI Sales Agent - Tool Executor
 * 
 * Executes function calls from Gemini
 */

import { FunctionCall, FunctionResponse } from '../../types';

export type SchedulingStrategy = 'INTERRUPT' | 'WHEN_IDLE' | 'SILENT';

/**
 * Determine scheduling strategy based on function name
 */
export function determineSchedulingStrategy(functionName: string): SchedulingStrategy {
  const immediateFunctions = [
    'check_product_availability',
    'get_pricing_info',
    'get_lead_history',
  ];
  
  const backgroundFunctions = [
    'send_follow_up_email',
    'update_crm_record',
  ];
  
  if (immediateFunctions.includes(functionName)) {
    return 'INTERRUPT';
  } else if (backgroundFunctions.includes(functionName)) {
    return 'WHEN_IDLE';
  }
  return 'SILENT';
}

/**
 * Tool Executor class
 */
export class ToolExecutor {
  private handlers: Map<string, (args: Record<string, unknown>) => Promise<unknown>> = new Map();

  /**
   * Register a function handler
   */
  registerHandler(
    functionName: string,
    handler: (args: Record<string, unknown>) => Promise<unknown>
  ): void {
    this.handlers.set(functionName, handler);
  }

  /**
   * Execute a function call
   */
  async execute(functionCall: FunctionCall): Promise<FunctionResponse> {
    const handler = this.handlers.get(functionCall.name);
    
    if (!handler) {
      console.warn(`ToolExecutor: No handler for function ${functionCall.name}`);
      return {
        id: functionCall.id,
        name: functionCall.name,
        response: {
          error: `Unknown function: ${functionCall.name}`,
          scheduling: 'SILENT',
        },
      };
    }

    try {
      const result = await handler(functionCall.args);
      const scheduling = determineSchedulingStrategy(functionCall.name);
      
      return {
        id: functionCall.id,
        name: functionCall.name,
        response: {
          result,
          scheduling,
        },
      };
    } catch (error) {
      console.error(`ToolExecutor: Error executing ${functionCall.name}:`, error);
      return {
        id: functionCall.id,
        name: functionCall.name,
        response: {
          error: error instanceof Error ? error.message : 'Unknown error',
          scheduling: 'SILENT',
        },
      };
    }
  }

  /**
   * Execute multiple function calls
   */
  async executeAll(functionCalls: FunctionCall[]): Promise<FunctionResponse[]> {
    const results = await Promise.all(
      functionCalls.map(call => this.execute(call))
    );
    return results;
  }

  /**
   * Register default mock handlers for testing
   */
  registerMockHandlers(): void {
    this.registerHandler('check_product_availability', async (args) => {
      return {
        available: true,
        quantity: args.quantity || 1,
        product_id: args.product_id,
      };
    });

    this.registerHandler('get_pricing_info', async (args) => {
      const productIds = args.product_ids as string[];
      return {
        prices: productIds.map(id => ({
          product_id: id,
          price: 99.99,
          currency: 'USD',
        })),
      };
    });

    this.registerHandler('schedule_appointment', async (args) => {
      return {
        success: true,
        appointment_id: `APT-${Date.now()}`,
        date: args.preferred_date,
        time: args.preferred_time,
      };
    });

    this.registerHandler('send_follow_up_email', async (args) => {
      console.log(`ToolExecutor: Would send email to ${args.prospect_email}`);
      return { sent: true };
    });

    this.registerHandler('update_crm_record', async (args) => {
      console.log(`ToolExecutor: Would update CRM for ${args.prospect_id}`);
      return { updated: true };
    });

    this.registerHandler('get_lead_history', async (args) => {
      return {
        phone_number: args.phone_number,
        interactions: [],
        first_contact: null,
      };
    });

    this.registerHandler('qualify_lead', async (args) => {
      return {
        lead_id: args.lead_id,
        qualified: true,
        score: 75,
      };
    });
  }
}

export default ToolExecutor;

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
    'check_calendar_availability',
    'get_product_details',
    'transfer_to_human',
  ];
  
  const backgroundFunctions = [
    'send_follow_up_email',
    'update_crm_record',
    'send_sms',
    'create_quote',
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

    this.registerHandler('transfer_to_human', async (args) => {
      console.log(`ToolExecutor: Transfer requested to ${args.department} - ${args.reason}`);
      return {
        success: true,
        transfer_id: `TRF-${Date.now()}`,
        department: args.department,
        estimated_wait: '2 minutes',
        message: 'Transferring you to a representative now.',
      };
    });

    this.registerHandler('check_calendar_availability', async (args) => {
      const date = args.date as string;
      const duration = (args.duration_minutes as number) || 30;
      
      // Generate mock available slots
      const slots = [
        { time: '09:00', available: true },
        { time: '10:00', available: true },
        { time: '11:00', available: false },
        { time: '14:00', available: true },
        { time: '15:00', available: true },
        { time: '16:00', available: false },
      ];
      
      return {
        date,
        duration_minutes: duration,
        available_slots: slots.filter(s => s.available).map(s => s.time),
        timezone: args.timezone || 'America/New_York',
      };
    });

    this.registerHandler('send_sms', async (args) => {
      console.log(`ToolExecutor: Would send SMS to ${args.phone_number}: ${args.message}`);
      return {
        sent: true,
        message_id: `SMS-${Date.now()}`,
        phone_number: args.phone_number,
      };
    });

    this.registerHandler('get_product_details', async (args) => {
      return {
        product_id: args.product_id,
        name: 'Enterprise Solution Package',
        description: 'Complete enterprise solution with all features included.',
        features: [
          'Unlimited users',
          '24/7 support',
          'Custom integrations',
          'Dedicated account manager',
        ],
        specs: args.include_specs ? {
          deployment: 'Cloud or On-premise',
          uptime_sla: '99.9%',
          data_retention: '7 years',
        } : undefined,
        reviews: args.include_reviews ? {
          average_rating: 4.8,
          total_reviews: 1250,
          highlights: ['Easy to use', 'Great support', 'Powerful features'],
        } : undefined,
      };
    });

    this.registerHandler('create_quote', async (args) => {
      const items = args.items as Array<{ product_id: string; quantity: number }>;
      const subtotal = items.reduce((sum, item) => sum + (item.quantity || 1) * 99.99, 0);
      const discount = args.discount_code ? subtotal * 0.1 : 0;
      
      return {
        quote_id: `QT-${Date.now()}`,
        prospect_name: args.prospect_name,
        prospect_email: args.prospect_email,
        items: items.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity || 1,
          unit_price: 99.99,
          total: (item.quantity || 1) * 99.99,
        })),
        subtotal,
        discount,
        total: subtotal - discount,
        valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        message: 'Quote created and will be emailed to the prospect.',
      };
    });
  }
}

export default ToolExecutor;

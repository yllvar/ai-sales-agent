/**
 * Voice AI Sales Agent - Sales Function Definitions
 * 
 * Function declarations for Gemini tool use
 */

import { FunctionDeclaration } from '../../types';

/**
 * Sales-specific function declarations
 */
export const salesFunctions: FunctionDeclaration[] = [
  {
    name: 'check_product_availability',
    description: 'Check if a product is available in inventory',
    parameters: {
      type: 'object',
      properties: {
        product_id: {
          type: 'string',
          description: 'The ID of the product to check',
        },
        quantity: {
          type: 'integer',
          description: 'The quantity requested',
        },
      },
      required: ['product_id'],
    },
  },
  {
    name: 'schedule_appointment',
    description: 'Schedule a sales appointment with a prospect',
    parameters: {
      type: 'object',
      properties: {
        prospect_name: {
          type: 'string',
          description: 'Name of the prospect',
        },
        preferred_date: {
          type: 'string',
          format: 'date',
          description: 'Preferred date for appointment (YYYY-MM-DD)',
        },
        preferred_time: {
          type: 'string',
          format: 'time',
          description: 'Preferred time for appointment (HH:MM)',
        },
        contact_method: {
          type: 'string',
          enum: ['phone', 'video', 'in_person'],
          description: 'Preferred contact method',
        },
      },
      required: ['prospect_name', 'preferred_date', 'preferred_time', 'contact_method'],
    },
  },
  {
    name: 'get_pricing_info',
    description: 'Get detailed pricing information for products',
    parameters: {
      type: 'object',
      properties: {
        product_ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of product IDs to get pricing for',
        },
        customer_type: {
          type: 'string',
          enum: ['new', 'existing', 'vip'],
          description: 'Type of customer for pricing tier',
        },
      },
      required: ['product_ids'],
    },
  },
  {
    name: 'send_follow_up_email',
    description: 'Send a follow-up email to the prospect',
    parameters: {
      type: 'object',
      properties: {
        prospect_email: {
          type: 'string',
          format: 'email',
          description: 'Email address of the prospect',
        },
        email_content: {
          type: 'string',
          description: 'Content of the follow-up email',
        },
      },
      required: ['prospect_email', 'email_content'],
    },
    behavior: 'NON_BLOCKING',
  },
  {
    name: 'update_crm_record',
    description: 'Update CRM record with conversation details',
    parameters: {
      type: 'object',
      properties: {
        prospect_id: {
          type: 'string',
          description: 'ID of the prospect in CRM',
        },
        interaction_summary: {
          type: 'string',
          description: 'Summary of the conversation',
        },
        next_steps: {
          type: 'string',
          description: 'Recommended next steps',
        },
      },
      required: ['prospect_id', 'interaction_summary'],
    },
    behavior: 'NON_BLOCKING',
  },
  {
    name: 'get_lead_history',
    description: 'Get previous interaction history with a lead',
    parameters: {
      type: 'object',
      properties: {
        phone_number: {
          type: 'string',
          description: 'Phone number of the lead',
        },
      },
      required: ['phone_number'],
    },
  },
  {
    name: 'qualify_lead',
    description: 'Record lead qualification data',
    parameters: {
      type: 'object',
      properties: {
        lead_id: {
          type: 'string',
          description: 'ID of the lead',
        },
        budget: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'enterprise'],
          description: 'Budget range',
        },
        timeline: {
          type: 'string',
          enum: ['immediate', '1_month', '3_months', '6_months', 'exploring'],
          description: 'Purchase timeline',
        },
        decision_maker: {
          type: 'boolean',
          description: 'Whether the contact is a decision maker',
        },
      },
      required: ['lead_id'],
    },
  },
  {
    name: 'transfer_to_human',
    description: 'Transfer the call to a human sales representative',
    parameters: {
      type: 'object',
      properties: {
        reason: {
          type: 'string',
          description: 'Reason for transfer',
        },
        department: {
          type: 'string',
          enum: ['sales', 'support', 'billing', 'technical'],
          description: 'Department to transfer to',
        },
        priority: {
          type: 'string',
          enum: ['normal', 'high', 'urgent'],
          description: 'Priority level of the transfer',
        },
      },
      required: ['reason', 'department'],
    },
  },
  {
    name: 'check_calendar_availability',
    description: 'Check available time slots for scheduling',
    parameters: {
      type: 'object',
      properties: {
        date: {
          type: 'string',
          format: 'date',
          description: 'Date to check availability (YYYY-MM-DD)',
        },
        duration_minutes: {
          type: 'integer',
          description: 'Duration of the meeting in minutes',
        },
        timezone: {
          type: 'string',
          description: 'Timezone for the availability check',
        },
      },
      required: ['date'],
    },
  },
  {
    name: 'send_sms',
    description: 'Send an SMS message to the prospect',
    parameters: {
      type: 'object',
      properties: {
        phone_number: {
          type: 'string',
          description: 'Phone number to send SMS to',
        },
        message: {
          type: 'string',
          description: 'SMS message content (max 160 characters)',
        },
      },
      required: ['phone_number', 'message'],
    },
    behavior: 'NON_BLOCKING',
  },
  {
    name: 'get_product_details',
    description: 'Get detailed information about a product',
    parameters: {
      type: 'object',
      properties: {
        product_id: {
          type: 'string',
          description: 'ID of the product',
        },
        include_specs: {
          type: 'boolean',
          description: 'Include technical specifications',
        },
        include_reviews: {
          type: 'boolean',
          description: 'Include customer reviews',
        },
      },
      required: ['product_id'],
    },
  },
  {
    name: 'create_quote',
    description: 'Create a price quote for the prospect',
    parameters: {
      type: 'object',
      properties: {
        prospect_name: {
          type: 'string',
          description: 'Name of the prospect',
        },
        prospect_email: {
          type: 'string',
          format: 'email',
          description: 'Email to send quote to',
        },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              product_id: { type: 'string' },
              quantity: { type: 'integer' },
            },
          },
          description: 'List of items for the quote',
        },
        discount_code: {
          type: 'string',
          description: 'Optional discount code',
        },
      },
      required: ['prospect_name', 'prospect_email', 'items'],
    },
  },
];

export default salesFunctions;

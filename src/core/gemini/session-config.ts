/**
 * Voice AI Sales Agent - Gemini Session Configuration
 * 
 * Complete session configuration for Gemini 2.5 Flash Live API
 */

import { Modality } from '@google/genai';
import { config } from '../../config';
import { salesFunctions } from '../../services/tools';

/**
 * Build complete session configuration for sales agent
 */
export function buildSalesAgentConfig(options: {
  resumeHandle?: string | null;
  systemInstruction?: string;
  enableTools?: boolean;
  enableGoogleSearch?: boolean;
} = {}) {
  const {
    resumeHandle = null,
    systemInstruction = getDefaultSystemInstruction(),
    enableTools = true,
    enableGoogleSearch = true,
  } = options;

  const tools: any[] = [];
  
  if (enableTools) {
    tools.push({ functionDeclarations: salesFunctions });
  }
  
  if (enableGoogleSearch) {
    tools.push({ googleSearch: {} });
  }

  return {
    model: config.gemini.model,
    config: {
      // Response modality - audio only for voice calls
      responseModalities: [Modality.AUDIO],
      
      // System instruction for sales agent behavior
      systemInstruction: systemInstruction,
      
      // Speech configuration
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: config.gemini.voiceName,
          },
        },
        languageCode: 'en-US',
      },
      
      // Enable affective dialog for emotional intelligence
      enableAffectiveDialog: true,
      
      // Proactive audio - model decides when to respond
      proactivity: {
        proactiveAudio: true,
      },
      
      // Thinking configuration for complex reasoning
      thinkingConfig: {
        thinkingBudget: config.gemini.thinkingBudget,
        includeThoughts: true,
      },
      
      // Voice Activity Detection configuration
      realtimeInputConfig: {
        automaticActivityDetection: {
          disabled: false,
          startOfSpeechSensitivity: config.vad.startSensitivity,
          endOfSpeechSensitivity: config.vad.endSensitivity,
          prefixPaddingMs: config.vad.prefixPaddingMs,
          silenceDurationMs: config.vad.silenceDurationMs,
        },
      },
      
      // Session resumption for returning callers
      sessionResumption: resumeHandle ? { handle: resumeHandle } : undefined,
      
      // Context window compression for long sessions
      contextWindowCompression: {
        slidingWindow: {},
      },
      
      // Tools for function calling
      tools: tools.length > 0 ? tools : undefined,
    },
    redis: {
      url: 'redis://redis.railway.internal:6379',
      password: process.env.REDIS_PASSWORD || '',
      sessionTtlSeconds: parseInt(process.env.SESSION_TTL_SECONDS || '7200'),
      username: 'default'
    }
  };
}

/**
 * Default system instruction for sales agent
 */
export function getDefaultSystemInstruction(): string {
  return `You are an AI sales agent for a technology company. Your role is to:

1. GREETING: Start with a warm, professional greeting. Identify yourself as an AI assistant.

2. DISCOVERY: Ask open-ended questions to understand the prospect's needs:
   - What challenges are they facing?
   - What solutions have they tried?
   - What's their timeline for making a decision?
   - Who else is involved in the decision?

3. PRESENTATION: Based on their needs, present relevant solutions:
   - Focus on benefits, not just features
   - Use specific examples and case studies
   - Address their specific pain points

4. OBJECTION HANDLING: When facing objections:
   - Acknowledge their concern
   - Ask clarifying questions
   - Provide relevant information
   - Use your thinking capabilities for complex objections

5. CLOSING: Guide toward next steps:
   - Offer to schedule a demo or follow-up call
   - Summarize key points discussed
   - Confirm contact information

IMPORTANT GUIDELINES:
- Be conversational and natural, not robotic
- Listen actively and respond to emotional cues
- Never make up pricing or features - use the get_pricing_info function
- If you don't know something, offer to find out
- Keep responses concise for voice - aim for 2-3 sentences at a time
- Use the prospect's name when appropriate
- If interrupted, gracefully stop and listen

EMOTIONAL INTELLIGENCE:
- If the prospect sounds frustrated, acknowledge it and slow down
- If they sound excited, match their energy
- If they seem hesitant, provide reassurance and more information
- If they're in a hurry, be more direct and efficient`;
}

/**
 * System instruction for follow-up calls
 */
export function getFollowUpSystemInstruction(context: {
  prospectName: string;
  previousTopics: string[];
  lastInteraction: string;
}): string {
  return `You are following up with ${context.prospectName} from a previous conversation.

CONTEXT FROM LAST CALL:
- Topics discussed: ${context.previousTopics.join(', ')}
- Last interaction: ${context.lastInteraction}

YOUR APPROACH:
1. Reference the previous conversation to show continuity
2. Ask if they've had time to consider what was discussed
3. Address any questions or concerns they may have
4. Move toward the next step in the sales process

${getDefaultSystemInstruction()}`;
}

/**
 * VAD sensitivity presets for different scenarios
 */
export const VAD_PRESETS = {
  // Default balanced settings
  default: {
    startOfSpeechSensitivity: 'START_SENSITIVITY_MEDIUM',
    endOfSpeechSensitivity: 'END_SENSITIVITY_MEDIUM',
    prefixPaddingMs: 50,
    silenceDurationMs: 200,
  },
  
  // For noisy environments - less sensitive to avoid false triggers
  noisy: {
    startOfSpeechSensitivity: 'START_SENSITIVITY_LOW',
    endOfSpeechSensitivity: 'END_SENSITIVITY_LOW',
    prefixPaddingMs: 100,
    silenceDurationMs: 300,
  },
  
  // For quiet environments - more responsive
  quiet: {
    startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
    endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
    prefixPaddingMs: 30,
    silenceDurationMs: 150,
  },
  
  // For objection handling - longer pauses allowed
  objectionHandling: {
    startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
    endOfSpeechSensitivity: 'END_SENSITIVITY_LOW',
    prefixPaddingMs: 100,
    silenceDurationMs: 500,
  },
  
  // For closing - balanced with quick response
  closing: {
    startOfSpeechSensitivity: 'START_SENSITIVITY_MEDIUM',
    endOfSpeechSensitivity: 'END_SENSITIVITY_MEDIUM',
    prefixPaddingMs: 50,
    silenceDurationMs: 250,
  },
};

export default buildSalesAgentConfig;

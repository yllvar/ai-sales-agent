/**
 * Voice AI Sales Agent - Type Definitions
 */

import { Modality } from '@google/genai';

// ============================================================================
// Gemini Types
// ============================================================================

export interface GeminiSessionConfig {
  model: string;
  config: {
    responseModalities: Modality[];
    enableAffectiveDialog?: boolean;
    proactivity?: {
      proactiveAudio: boolean;
    };
    thinkingConfig?: {
      thinkingBudget: number;
      includeThoughts: boolean;
    };
    speechConfig?: {
      voiceConfig: {
        prebuiltVoiceConfig: {
          voiceName: string;
        };
      };
      languageCode?: string;
    };
    tools?: Array<{
      functionDeclarations?: FunctionDeclaration[];
      googleSearch?: Record<string, unknown>;
    }>;
    realtimeInputConfig?: {
      automaticActivityDetection: {
        disabled: boolean;
        startOfSpeechSensitivity?: string;
        endOfSpeechSensitivity?: string;
        prefixPaddingMs?: number;
        silenceDurationMs?: number;
      };
    };
    sessionResumption?: {
      handle: string | null;
    };
    contextWindowCompression?: {
      slidingWindow: Record<string, unknown>;
      triggerTokens?: number;
    };
  };
}

export interface GeminiMessage {
  serverContent?: {
    modelTurn?: {
      parts: Array<{
        inlineData?: {
          data: string;
          mimeType: string;
        };
        thought?: {
          content: string;
          confidence: number;
          reasoningPath: string;
        };
      }>;
    };
    interrupted?: boolean;
    turnComplete?: boolean;
  };
  sessionResumptionUpdate?: {
    resumable: boolean;
    newHandle: string;
  };
  toolCall?: {
    functionCalls: FunctionCall[];
  };
  goAway?: {
    timeLeft: number;
  };
  usageMetadata?: {
    totalTokenCount: number;
  };
}

// ============================================================================
// Function Calling Types
// ============================================================================

export interface FunctionDeclaration {
  name: string;
  description: string;
  parameters: {
    type: string;
    properties: Record<string, {
      type: string;
      description?: string;
      format?: string;
      enum?: string[];
      items?: { type: string };
    }>;
    required: string[];
  };
  behavior?: 'NON_BLOCKING';
}

export interface FunctionCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface FunctionResponse {
  id: string;
  name: string;
  response: {
    result?: unknown;
    error?: string;
    scheduling?: 'INTERRUPT' | 'WHEN_IDLE' | 'SILENT';
  };
}

// ============================================================================
// Session Types
// ============================================================================

export interface SessionData {
  token: string;
  conversationId: string;
  createdAt: number;
  expiresAt: number;
  context?: ConversationContext;
}

export interface ConversationContext {
  leadId?: string;
  leadName?: string;
  conversationStage: ConversationStage;
  emotionalState?: EmotionalState;
  thoughts?: ThoughtSummary[];
  previousTopics?: string[];
  lastInteraction?: number;
  resumptionCount?: number;
  lastResumedAt?: number;
}

export type ConversationStage =
  | 'greeting'
  | 'introduction'
  | 'discovery'
  | 'presentation'
  | 'objection_handling'
  | 'closing'
  | 'follow_up';

export interface EmotionalState {
  valence: number;      // -1 (negative) to 1 (positive)
  arousal: number;      // 0 (calm) to 1 (excited)
  engagement: number;   // 0 (disengaged) to 1 (engaged)
  timestamp: number;
}

export interface ThoughtSummary {
  content: string;
  confidence: number;
  timestamp: number;
}

// ============================================================================
// Twilio Types
// ============================================================================

export interface TwilioCallEvent {
  CallSid: string;
  AccountSid: string;
  From: string;
  To: string;
  CallStatus: TwilioCallStatus;
  Direction: 'inbound' | 'outbound-api' | 'outbound-dial';
}

export type TwilioCallStatus =
  | 'queued'
  | 'ringing'
  | 'in-progress'
  | 'completed'
  | 'busy'
  | 'failed'
  | 'no-answer'
  | 'canceled';

export interface TwilioMediaMessage {
  event: 'connected' | 'start' | 'media' | 'stop' | 'mark';
  sequenceNumber?: string;
  streamSid?: string;
  start?: {
    streamSid: string;
    accountSid: string;
    callSid: string;
    tracks: string[];
    mediaFormat: {
      encoding: string;
      sampleRate: number;
      channels: number;
    };
  };
  media?: {
    track: string;
    chunk: string;
    timestamp: string;
    payload: string;
  };
  mark?: {
    name: string;
  };
}

// ============================================================================
// Audio Types
// ============================================================================

export interface AudioConfig {
  inputSampleRate: number;
  outputSampleRate: number;
  channels: number;
  bitDepth: number;
}

export interface AudioChunk {
  data: Buffer;
  timestamp: number;
  sampleRate: number;
}

// ============================================================================
// Analytics Types
// ============================================================================

export interface CallMetrics {
  callId: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  latencyMs: number[];
  interruptionCount: number;
  toolCallCount: number;
  conversionResult?: 'appointment' | 'callback' | 'not_interested' | 'no_answer';
}

export interface VADMetrics {
  interruptionCount: number;
  falsePositiveCount: number;
  missedDetectionCount: number;
  averageResponseTime: number;
}

// ============================================================================
// Configuration Types
// ============================================================================

export interface AppConfig {
  gemini: {
    apiKey: string;
    model: string;
    thinkingBudget: number;
    voiceName: string;
  };
  twilio: {
    accountSid: string;
    authToken: string;
    phoneNumber?: string;
  };
  redis: {
    url: string;
    sessionTtlSeconds: number;
    username?: string;
    password?: string;
  };
  server: {
    port: number;
    host: string;
  };
  vad: {
    startSensitivity: string;
    endSensitivity: string;
    prefixPaddingMs: number;
    silenceDurationMs: number;
  };
}

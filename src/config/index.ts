/**
 * Voice AI Sales Agent - Configuration
 */

import dotenv from 'dotenv';
import { AppConfig } from '../types';

// Load environment variables from .env file
dotenv.config();

function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (!value && defaultValue === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value || defaultValue || '';
}

function getEnvVarInt(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Invalid integer for environment variable: ${key}`);
  }
  return parsed;
}

export const config: AppConfig = {
  gemini: {
    apiKey: getEnvVar('GEMINI_API_KEY'),
    model: getEnvVar('GEMINI_MODEL', 'gemini-2.5-flash-native-audio-preview-12-2025'),
    thinkingBudget: getEnvVarInt('GEMINI_THINKING_BUDGET', 2048),
    voiceName: getEnvVar('GEMINI_VOICE_NAME', 'Kore'),
  },
  twilio: {
    accountSid: getEnvVar('TWILIO_ACCOUNT_SID'),
    authToken: getEnvVar('TWILIO_AUTH_TOKEN'),
    phoneNumber: process.env.TWILIO_PHONE_NUMBER,
  },
  redis: {
    url: process.env.REDIS_URL || process.env.REDIS_PUBLIC_URL || `redis://${process.env.REDISHOST || 'localhost'}:${process.env.REDISPORT || '6379'}`,
    sessionTtlSeconds: getEnvVarInt('SESSION_TTL_SECONDS', 7200), // 2 hours
    username: process.env.REDIS_USERNAME || process.env.REDISUSER || process.env.REDIS_USER || 'default',
    password: process.env.REDIS_PASSWORD || process.env.REDISPASSWORD,
  },
  server: {
    port: getEnvVarInt('PORT', 3000),
    host: getEnvVar('HOST', '0.0.0.0'),
  },
  vad: {
    startSensitivity: getEnvVar('VAD_START_SENSITIVITY', 'START_SENSITIVITY_MEDIUM'),
    endSensitivity: getEnvVar('VAD_END_SENSITIVITY', 'END_SENSITIVITY_MEDIUM'),
    prefixPaddingMs: getEnvVarInt('VAD_PREFIX_PADDING_MS', 50),
    silenceDurationMs: getEnvVarInt('VAD_SILENCE_DURATION_MS', 200),
  },
};

export default config;

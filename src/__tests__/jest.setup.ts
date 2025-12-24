/**
 * Test Setup for Server-Side Tests
 * 
 * This setup file is for Node.js environment tests (server components)
 */

import { jest } from '@jest/globals';

// Set test environment variables
process.env.GEMINI_API_KEY = 'test-api-key';
process.env.TWILIO_ACCOUNT_SID = 'test-account-sid';
process.env.TWILIO_AUTH_TOKEN = 'test-auth-token';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.NODE_ENV = 'test';

// Global test timeout
jest.setTimeout(10000);

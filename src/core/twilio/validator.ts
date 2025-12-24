/**
 * Voice AI Sales Agent - Twilio Request Validator
 * 
 * Validates incoming Twilio webhook requests
 */

import { Request } from 'express';
import crypto from 'crypto';
import { config } from '../../config';

/**
 * Validate Twilio webhook signature
 */
export function validateTwilioSignature(req: Request): boolean {
  const twilioSignature = req.headers['x-twilio-signature'] as string;
  
  if (!twilioSignature) {
    console.warn('TwilioValidator: Missing X-Twilio-Signature header');
    return false;
  }

  // Build the full URL
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers.host;
  const url = `${protocol}://${host}${req.originalUrl}`;

  // Build the data string
  let data = url;
  
  // Sort and append POST parameters
  if (req.body) {
    const sortedKeys = Object.keys(req.body).sort();
    for (const key of sortedKeys) {
      data += key + req.body[key];
    }
  }

  // Calculate expected signature
  const expectedSignature = crypto
    .createHmac('sha1', config.twilio.authToken)
    .update(Buffer.from(data, 'utf-8'))
    .digest('base64');

  // Compare signatures (timing-safe)
  try {
    return crypto.timingSafeEqual(
      Buffer.from(twilioSignature),
      Buffer.from(expectedSignature)
    );
  } catch {
    return false;
  }
}

/**
 * Express middleware for Twilio signature validation
 */
export function twilioValidationMiddleware(req: Request, res: any, next: any): void {
  // Skip validation in development
  if (process.env.NODE_ENV === 'development' && process.env.SKIP_TWILIO_VALIDATION === 'true') {
    return next();
  }

  if (validateTwilioSignature(req)) {
    next();
  } else {
    console.warn('TwilioValidator: Invalid signature from', req.ip);
    res.status(403).send('Forbidden');
  }
}

/**
 * Validate phone number format
 */
export function validatePhoneNumber(phoneNumber: string): boolean {
  // E.164 format: +[country code][number]
  const e164Regex = /^\+[1-9]\d{1,14}$/;
  return e164Regex.test(phoneNumber);
}

/**
 * Sanitize phone number to E.164 format
 */
export function sanitizePhoneNumber(phoneNumber: string): string {
  // Remove all non-digit characters except leading +
  let cleaned = phoneNumber.replace(/[^\d+]/g, '');
  
  // Ensure it starts with +
  if (!cleaned.startsWith('+')) {
    // Assume US number if no country code
    if (cleaned.length === 10) {
      cleaned = '+1' + cleaned;
    } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
      cleaned = '+' + cleaned;
    }
  }
  
  return cleaned;
}

export default {
  validateTwilioSignature,
  twilioValidationMiddleware,
  validatePhoneNumber,
  sanitizePhoneNumber,
};

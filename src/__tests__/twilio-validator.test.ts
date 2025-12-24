/**
 * Twilio Validator Unit Tests
 */

import {
  validatePhoneNumber,
  sanitizePhoneNumber,
} from '../core/twilio/validator';

describe('Twilio Validator', () => {
  describe('validatePhoneNumber', () => {
    it('should validate correct E.164 format', () => {
      expect(validatePhoneNumber('+12025551234')).toBe(true);
      expect(validatePhoneNumber('+442071234567')).toBe(true);
      expect(validatePhoneNumber('+60123456789')).toBe(true);
    });

    it('should reject invalid formats', () => {
      expect(validatePhoneNumber('12025551234')).toBe(false); // Missing +
      expect(validatePhoneNumber('+0123456789')).toBe(false); // Starts with 0
      expect(validatePhoneNumber('(202) 555-1234')).toBe(false); // US format
      expect(validatePhoneNumber('')).toBe(false); // Empty
      expect(validatePhoneNumber('+1')).toBe(false); // Too short
    });
  });

  describe('sanitizePhoneNumber', () => {
    it('should keep valid E.164 numbers unchanged', () => {
      expect(sanitizePhoneNumber('+12025551234')).toBe('+12025551234');
    });

    it('should add + to numbers starting with country code', () => {
      expect(sanitizePhoneNumber('12025551234')).toBe('+12025551234');
    });

    it('should convert 10-digit US numbers', () => {
      expect(sanitizePhoneNumber('2025551234')).toBe('+12025551234');
    });

    it('should remove formatting characters', () => {
      expect(sanitizePhoneNumber('(202) 555-1234')).toBe('+12025551234');
      expect(sanitizePhoneNumber('202-555-1234')).toBe('+12025551234');
      expect(sanitizePhoneNumber('202.555.1234')).toBe('+12025551234');
    });

    it('should handle international numbers with +', () => {
      expect(sanitizePhoneNumber('+44 20 7123 4567')).toBe('+442071234567');
    });
  });
});

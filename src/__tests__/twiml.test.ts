/**
 * TwiML Generator Unit Tests
 */

import {
  generateStreamTwiML,
  generateHoldTwiML,
  generateTransferTwiML,
  generateEndCallTwiML,
  generateVoicemailTwiML,
} from '../core/twilio/twiml';

describe('TwiML Generator', () => {
  describe('generateStreamTwiML', () => {
    it('should generate valid TwiML with stream URL', () => {
      const twiml = generateStreamTwiML({
        streamUrl: 'wss://example.com/media',
      });
      
      expect(twiml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(twiml).toContain('<Response>');
      expect(twiml).toContain('<Connect>');
      expect(twiml).toContain('<Stream url="wss://example.com/media">');
      expect(twiml).toContain('</Response>');
    });

    it('should include welcome message when provided', () => {
      const twiml = generateStreamTwiML({
        streamUrl: 'wss://example.com/media',
        welcomeMessage: 'Hello, welcome to our service!',
      });
      
      expect(twiml).toContain('<Say voice="Polly.Matthew">Hello, welcome to our service!</Say>');
    });

    it('should escape XML special characters', () => {
      const twiml = generateStreamTwiML({
        streamUrl: 'wss://example.com/media',
        welcomeMessage: 'Hello & welcome <user>!',
      });
      
      expect(twiml).toContain('Hello &amp; welcome &lt;user&gt;!');
    });

    it('should include Record element when recordCall is true', () => {
      const twiml = generateStreamTwiML({
        streamUrl: 'wss://example.com/media',
        recordCall: true,
      });
      
      expect(twiml).toContain('<Record');
    });
  });

  describe('generateHoldTwiML', () => {
    it('should generate hold TwiML with message', () => {
      const twiml = generateHoldTwiML('Please hold while we connect you.');
      
      expect(twiml).toContain('<Say voice="Polly.Matthew">Please hold while we connect you.</Say>');
      expect(twiml).toContain('<Pause length="30" />');
    });

    it('should include music URL when provided', () => {
      const twiml = generateHoldTwiML('Please hold.', 'https://example.com/music.mp3');
      
      expect(twiml).toContain('<Play loop="0">https://example.com/music.mp3</Play>');
      expect(twiml).not.toContain('<Pause');
    });
  });

  describe('generateTransferTwiML', () => {
    it('should generate transfer TwiML', () => {
      const twiml = generateTransferTwiML('+1234567890');
      
      expect(twiml).toContain('<Say voice="Polly.Matthew">Please hold while I transfer you to a representative.</Say>');
      expect(twiml).toContain('<Dial>');
      expect(twiml).toContain('<Number>+1234567890</Number>');
    });

    it('should include callerId when provided', () => {
      const twiml = generateTransferTwiML('+1234567890', '+0987654321');
      
      expect(twiml).toContain('callerId="+0987654321"');
    });
  });

  describe('generateEndCallTwiML', () => {
    it('should generate end call TwiML without message', () => {
      const twiml = generateEndCallTwiML();
      
      expect(twiml).toContain('<Hangup />');
      expect(twiml).not.toContain('<Say');
    });

    it('should include goodbye message when provided', () => {
      const twiml = generateEndCallTwiML('Thank you for calling. Goodbye!');
      
      expect(twiml).toContain('<Say voice="Polly.Matthew">Thank you for calling. Goodbye!</Say>');
      expect(twiml).toContain('<Hangup />');
    });
  });

  describe('generateVoicemailTwiML', () => {
    it('should generate voicemail TwiML', () => {
      const twiml = generateVoicemailTwiML({
        greeting: 'Please leave a message after the beep.',
      });
      
      expect(twiml).toContain('<Say voice="Polly.Matthew">Please leave a message after the beep.</Say>');
      expect(twiml).toContain('<Record');
      expect(twiml).toContain('maxLength="120"');
      expect(twiml).toContain('transcribe="true"');
    });

    it('should use custom maxLength', () => {
      const twiml = generateVoicemailTwiML({
        greeting: 'Leave a message.',
        maxLength: 60,
      });
      
      expect(twiml).toContain('maxLength="60"');
    });

    it('should include recording status callback', () => {
      const twiml = generateVoicemailTwiML({
        greeting: 'Leave a message.',
        recordingStatusCallback: 'https://example.com/recording-status',
      });
      
      expect(twiml).toContain('recordingStatusCallback="https://example.com/recording-status"');
    });
  });
});

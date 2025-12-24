/**
 * Voice AI Sales Agent - TwiML Generator
 * 
 * Generates TwiML responses for Twilio voice calls
 */

export interface TwiMLOptions {
  streamUrl: string;
  welcomeMessage?: string;
  timeout?: number;
  recordCall?: boolean;
}

/**
 * Generate TwiML for incoming call with media stream
 */
export function generateStreamTwiML(options: TwiMLOptions): string {
  const {
    streamUrl,
    welcomeMessage,
    timeout = 3600,
    recordCall = false,
  } = options;

  let twiml = '<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n';

  // Optional welcome message before connecting
  if (welcomeMessage) {
    twiml += `  <Say voice="Polly.Matthew">${escapeXml(welcomeMessage)}</Say>\n`;
  }

  // Optional call recording
  if (recordCall) {
    twiml += '  <Record transcribe="true" maxLength="3600" />\n';
  }

  // Connect to media stream
  twiml += '  <Connect>\n';
  twiml += `    <Stream url="${escapeXml(streamUrl)}">\n`;
  twiml += '      <Parameter name="direction" value="both" />\n';
  twiml += '    </Stream>\n';
  twiml += '  </Connect>\n';

  twiml += '</Response>';

  return twiml;
}

/**
 * Generate TwiML for call hold/wait
 */
export function generateHoldTwiML(message: string, musicUrl?: string): string {
  let twiml = '<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n';

  twiml += `  <Say voice="Polly.Matthew">${escapeXml(message)}</Say>\n`;

  if (musicUrl) {
    twiml += `  <Play loop="0">${escapeXml(musicUrl)}</Play>\n`;
  } else {
    twiml += '  <Pause length="30" />\n';
  }

  twiml += '</Response>';

  return twiml;
}

/**
 * Generate TwiML for call transfer
 */
export function generateTransferTwiML(phoneNumber: string, callerId?: string): string {
  let twiml = '<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n';

  twiml += '  <Say voice="Polly.Matthew">Please hold while I transfer you to a representative.</Say>\n';
  
  if (callerId) {
    twiml += `  <Dial callerId="${escapeXml(callerId)}">\n`;
  } else {
    twiml += '  <Dial>\n';
  }
  
  twiml += `    <Number>${escapeXml(phoneNumber)}</Number>\n`;
  twiml += '  </Dial>\n';

  twiml += '</Response>';

  return twiml;
}

/**
 * Generate TwiML for call end
 */
export function generateEndCallTwiML(message?: string): string {
  let twiml = '<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n';

  if (message) {
    twiml += `  <Say voice="Polly.Matthew">${escapeXml(message)}</Say>\n`;
  }

  twiml += '  <Hangup />\n';
  twiml += '</Response>';

  return twiml;
}

/**
 * Generate TwiML for voicemail
 */
export function generateVoicemailTwiML(options: {
  greeting: string;
  maxLength?: number;
  transcribe?: boolean;
  recordingStatusCallback?: string;
}): string {
  const {
    greeting,
    maxLength = 120,
    transcribe = true,
    recordingStatusCallback,
  } = options;

  let twiml = '<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n';

  twiml += `  <Say voice="Polly.Matthew">${escapeXml(greeting)}</Say>\n`;
  
  twiml += `  <Record maxLength="${maxLength}" transcribe="${transcribe}"`;
  
  if (recordingStatusCallback) {
    twiml += ` recordingStatusCallback="${escapeXml(recordingStatusCallback)}"`;
  }
  
  twiml += ' />\n';

  twiml += '</Response>';

  return twiml;
}

/**
 * Escape XML special characters
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default {
  generateStreamTwiML,
  generateHoldTwiML,
  generateTransferTwiML,
  generateEndCallTwiML,
  generateVoicemailTwiML,
};

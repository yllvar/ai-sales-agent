/**
 * Voice AI Sales Agent - Audio Processor
 * 
 * Handles audio format conversion between Twilio and Gemini:
 * - Twilio: mulaw 8kHz
 * - Gemini Input: PCM 16-bit 16kHz
 * - Gemini Output: PCM 16-bit 24kHz
 */

import { AudioChunk, AudioConfig } from '../../types';

export const AUDIO_CONFIG: AudioConfig = {
  inputSampleRate: 16000,   // Gemini input
  outputSampleRate: 24000,  // Gemini output
  channels: 1,              // Mono
  bitDepth: 16,             // 16-bit PCM
};

export const TWILIO_AUDIO_CONFIG = {
  sampleRate: 8000,
  encoding: 'audio/x-mulaw',
};

/**
 * Convert Float32Array audio data to Int16Array PCM
 */
export function float32ToInt16(float32Array: Float32Array): Int16Array {
  const int16Array = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    // Clamp to [-1, 1] range and convert to Int16
    const sample = Math.max(-1, Math.min(1, float32Array[i]));
    int16Array[i] = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
  }
  return int16Array;
}

/**
 * Convert Int16Array PCM to Float32Array
 */
export function int16ToFloat32(int16Array: Int16Array): Float32Array {
  const float32Array = new Float32Array(int16Array.length);
  for (let i = 0; i < int16Array.length; i++) {
    float32Array[i] = int16Array[i] / 0x8000;
  }
  return float32Array;
}

/**
 * Encode binary data to base64
 */
export function encodeBase64(data: Uint8Array): string {
  return Buffer.from(data).toString('base64');
}

/**
 * Decode base64 to binary data
 */
export function decodeBase64(base64: string): Uint8Array {
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

/**
 * Convert mulaw to linear PCM (16-bit)
 * Used for Twilio -> Gemini conversion
 */
export function mulawToLinear(mulawByte: number): number {
  const MULAW_BIAS = 33;
  const MULAW_MAX = 0x1FFF;
  
  mulawByte = ~mulawByte;
  const sign = (mulawByte & 0x80) ? -1 : 1;
  const exponent = (mulawByte >> 4) & 0x07;
  const mantissa = mulawByte & 0x0F;
  
  let sample = ((mantissa << 3) + MULAW_BIAS) << exponent;
  sample -= MULAW_BIAS;
  
  return sign * Math.min(sample, MULAW_MAX);
}

/**
 * Convert linear PCM (16-bit) to mulaw
 * Used for Gemini -> Twilio conversion
 */
export function linearToMulaw(sample: number): number {
  const MULAW_BIAS = 33;
  const MULAW_MAX = 0x7F7F;
  const MULAW_CLIP = 32635;
  
  const sign = sample < 0 ? 0x80 : 0;
  sample = Math.abs(sample);
  
  if (sample > MULAW_CLIP) {
    sample = MULAW_CLIP;
  }
  
  sample += MULAW_BIAS;
  
  let exponent = 7;
  for (let expMask = 0x4000; (sample & expMask) === 0 && exponent > 0; exponent--, expMask >>= 1) {
    // Find the exponent
  }
  
  const mantissa = (sample >> (exponent + 3)) & 0x0F;
  const mulawByte = ~(sign | (exponent << 4) | mantissa);
  
  return mulawByte & 0xFF;
}

/**
 * Convert mulaw buffer to PCM Int16 buffer
 */
export function mulawBufferToLinear(mulawBuffer: Buffer): Int16Array {
  const pcmBuffer = new Int16Array(mulawBuffer.length);
  for (let i = 0; i < mulawBuffer.length; i++) {
    pcmBuffer[i] = mulawToLinear(mulawBuffer[i]);
  }
  return pcmBuffer;
}

/**
 * Convert PCM Int16 buffer to mulaw buffer
 */
export function linearBufferToMulaw(pcmBuffer: Int16Array): Buffer {
  const mulawBuffer = Buffer.alloc(pcmBuffer.length);
  for (let i = 0; i < pcmBuffer.length; i++) {
    mulawBuffer[i] = linearToMulaw(pcmBuffer[i]);
  }
  return mulawBuffer;
}

/**
 * Resample audio from one sample rate to another using linear interpolation
 */
export function resample(
  input: Int16Array,
  inputSampleRate: number,
  outputSampleRate: number
): Int16Array {
  if (inputSampleRate === outputSampleRate) {
    return input;
  }
  
  const ratio = inputSampleRate / outputSampleRate;
  const outputLength = Math.floor(input.length / ratio);
  const output = new Int16Array(outputLength);
  
  for (let i = 0; i < outputLength; i++) {
    const srcIndex = i * ratio;
    const srcIndexFloor = Math.floor(srcIndex);
    const srcIndexCeil = Math.min(srcIndexFloor + 1, input.length - 1);
    const fraction = srcIndex - srcIndexFloor;
    
    // Linear interpolation
    output[i] = Math.round(
      input[srcIndexFloor] * (1 - fraction) + input[srcIndexCeil] * fraction
    );
  }
  
  return output;
}

/**
 * Process incoming Twilio audio for Gemini
 * Converts mulaw 8kHz -> PCM 16kHz
 */
export function processTwilioToGemini(twilioPayload: string): {
  data: string;
  mimeType: string;
} {
  // Decode base64 mulaw audio
  const mulawBuffer = Buffer.from(twilioPayload, 'base64');
  
  // Convert mulaw to linear PCM
  const pcm8k = mulawBufferToLinear(mulawBuffer);
  
  // Resample from 8kHz to 16kHz
  const pcm16k = resample(pcm8k, 8000, 16000);
  
  // Encode to base64
  const base64Data = encodeBase64(new Uint8Array(pcm16k.buffer));
  
  return {
    data: base64Data,
    mimeType: 'audio/pcm;rate=16000',
  };
}

/**
 * Process Gemini audio for Twilio
 * Converts PCM 24kHz -> mulaw 8kHz
 */
export function processGeminiToTwilio(geminiData: string): string {
  // Decode base64 PCM audio
  const pcmBuffer = decodeBase64(geminiData);
  const pcm24k = new Int16Array(pcmBuffer.buffer);
  
  // Resample from 24kHz to 8kHz
  const pcm8k = resample(pcm24k, 24000, 8000);
  
  // Convert to mulaw
  const mulawBuffer = linearBufferToMulaw(pcm8k);
  
  // Encode to base64
  return mulawBuffer.toString('base64');
}

/**
 * Create audio chunk for Gemini API
 */
export function createGeminiAudioChunk(pcmData: Float32Array): {
  data: string;
  mimeType: string;
} {
  const int16Data = float32ToInt16(pcmData);
  const base64Data = encodeBase64(new Uint8Array(int16Data.buffer));
  
  return {
    data: base64Data,
    mimeType: 'audio/pcm;rate=16000',
  };
}

export class AudioProcessor {
  private inputBuffer: Int16Array[] = [];
  private outputBuffer: Int16Array[] = [];
  
  /**
   * Add audio chunk to input buffer
   */
  addInputChunk(chunk: AudioChunk): void {
    const int16Data = new Int16Array(chunk.data.buffer);
    this.inputBuffer.push(int16Data);
  }
  
  /**
   * Get and clear input buffer
   */
  flushInputBuffer(): Int16Array {
    if (this.inputBuffer.length === 0) {
      return new Int16Array(0);
    }
    
    const totalLength = this.inputBuffer.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Int16Array(totalLength);
    
    let offset = 0;
    for (const chunk of this.inputBuffer) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    
    this.inputBuffer = [];
    return result;
  }
  
  /**
   * Add audio chunk to output buffer
   */
  addOutputChunk(data: Int16Array): void {
    this.outputBuffer.push(data);
  }
  
  /**
   * Get next output chunk if available
   */
  getNextOutputChunk(): Int16Array | null {
    return this.outputBuffer.shift() || null;
  }
  
  /**
   * Check if output buffer has data
   */
  hasOutputData(): boolean {
    return this.outputBuffer.length > 0;
  }
  
  /**
   * Clear all buffers
   */
  clearBuffers(): void {
    this.inputBuffer = [];
    this.outputBuffer = [];
  }
}

export default AudioProcessor;

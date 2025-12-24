/**
 * Audio Processor Unit Tests
 */

import {
  float32ToInt16,
  int16ToFloat32,
  encodeBase64,
  decodeBase64,
  mulawToLinear,
  linearToMulaw,
  resample,
  processTwilioToGemini,
  processGeminiToTwilio,
  createGeminiAudioChunk,
  AudioProcessor,
} from '../core/audio/processor';

describe('AudioProcessor', () => {
  describe('float32ToInt16', () => {
    it('should convert Float32Array to Int16Array', () => {
      const float32 = new Float32Array([0, 0.5, -0.5, 1, -1]);
      const int16 = float32ToInt16(float32);
      
      expect(int16).toBeInstanceOf(Int16Array);
      expect(int16.length).toBe(5);
      expect(int16[0]).toBe(0);
      expect(int16[1]).toBeCloseTo(16384, -2); // 0.5 * 32767
      expect(int16[2]).toBeCloseTo(-16384, -2); // -0.5 * 32768
    });

    it('should clamp values outside [-1, 1]', () => {
      const float32 = new Float32Array([1.5, -1.5]);
      const int16 = float32ToInt16(float32);
      
      expect(int16[0]).toBe(32767); // Clamped to max
      expect(int16[1]).toBe(-32768); // Clamped to min
    });
  });

  describe('int16ToFloat32', () => {
    it('should convert Int16Array to Float32Array', () => {
      const int16 = new Int16Array([0, 16384, -16384, 32767, -32768]);
      const float32 = int16ToFloat32(int16);
      
      expect(float32).toBeInstanceOf(Float32Array);
      expect(float32.length).toBe(5);
      expect(float32[0]).toBe(0);
      expect(float32[1]).toBeCloseTo(0.5, 1);
      expect(float32[2]).toBeCloseTo(-0.5, 1);
    });
  });

  describe('Base64 encoding/decoding', () => {
    it('should encode and decode correctly', () => {
      const original = new Uint8Array([0, 1, 2, 255, 128, 64]);
      const encoded = encodeBase64(original);
      const decoded = decodeBase64(encoded);
      
      expect(decoded).toEqual(original);
    });

    it('should handle empty arrays', () => {
      const original = new Uint8Array([]);
      const encoded = encodeBase64(original);
      const decoded = decodeBase64(encoded);
      
      expect(decoded.length).toBe(0);
    });
  });

  describe('mulaw conversion', () => {
    it('should convert mulaw to linear', () => {
      // Test that mulaw values produce reasonable linear values
      const testValues = [0, 64, 128, 192, 255];
      
      for (const mulawValue of testValues) {
        const linear = mulawToLinear(mulawValue);
        // Linear values should be within Int16 range
        expect(linear).toBeGreaterThanOrEqual(-32768);
        expect(linear).toBeLessThanOrEqual(32767);
      }
    });

    it('should convert linear to mulaw', () => {
      // Test that linear values produce valid mulaw bytes
      const testValues = [0, 1000, -1000, 16000, -16000];
      
      for (const linearValue of testValues) {
        const mulaw = linearToMulaw(linearValue);
        // Mulaw values should be 0-255
        expect(mulaw).toBeGreaterThanOrEqual(0);
        expect(mulaw).toBeLessThanOrEqual(255);
      }
    });

    it('should handle silence (mulaw 255)', () => {
      const linear = mulawToLinear(255);
      expect(Math.abs(linear)).toBeLessThan(100); // Near zero
    });
  });

  describe('resample', () => {
    it('should not change data when sample rates are equal', () => {
      const input = new Int16Array([100, 200, 300, 400, 500]);
      const output = resample(input, 16000, 16000);
      
      expect(output).toEqual(input);
    });

    it('should downsample correctly', () => {
      // 16kHz to 8kHz should halve the samples
      const input = new Int16Array([100, 150, 200, 250, 300, 350, 400, 450]);
      const output = resample(input, 16000, 8000);
      
      expect(output.length).toBe(4);
    });

    it('should upsample correctly', () => {
      // 8kHz to 16kHz should double the samples
      const input = new Int16Array([100, 200, 300, 400]);
      const output = resample(input, 8000, 16000);
      
      expect(output.length).toBe(8);
    });
  });

  describe('createGeminiAudioChunk', () => {
    it('should create properly formatted audio chunk', () => {
      const pcmData = new Float32Array([0.1, -0.2, 0.3, -0.4]);
      const chunk = createGeminiAudioChunk(pcmData);
      
      expect(chunk).toHaveProperty('data');
      expect(chunk).toHaveProperty('mimeType');
      expect(chunk.mimeType).toBe('audio/pcm;rate=16000');
      expect(typeof chunk.data).toBe('string'); // Base64 encoded
    });
  });

  describe('AudioProcessor class', () => {
    let processor: AudioProcessor;

    beforeEach(() => {
      processor = new AudioProcessor();
    });

    it('should start with empty buffers', () => {
      expect(processor.hasOutputData()).toBe(false);
      expect(processor.getNextOutputChunk()).toBeNull();
    });

    it('should flush input buffer correctly', () => {
      const chunk1 = { data: Buffer.from(new Int16Array([1, 2, 3]).buffer), timestamp: Date.now(), sampleRate: 16000 };
      const chunk2 = { data: Buffer.from(new Int16Array([4, 5, 6]).buffer), timestamp: Date.now(), sampleRate: 16000 };
      
      processor.addInputChunk(chunk1);
      processor.addInputChunk(chunk2);
      
      const flushed = processor.flushInputBuffer();
      expect(flushed.length).toBe(6);
    });

    it('should manage output buffer correctly', () => {
      const data1 = new Int16Array([1, 2, 3]);
      const data2 = new Int16Array([4, 5, 6]);
      
      processor.addOutputChunk(data1);
      processor.addOutputChunk(data2);
      
      expect(processor.hasOutputData()).toBe(true);
      expect(processor.getNextOutputChunk()).toEqual(data1);
      expect(processor.getNextOutputChunk()).toEqual(data2);
      expect(processor.hasOutputData()).toBe(false);
    });

    it('should clear all buffers', () => {
      const chunk = { data: Buffer.from(new Int16Array([1, 2, 3]).buffer), timestamp: Date.now(), sampleRate: 16000 };
      processor.addInputChunk(chunk);
      processor.addOutputChunk(new Int16Array([4, 5, 6]));
      
      processor.clearBuffers();
      
      expect(processor.flushInputBuffer().length).toBe(0);
      expect(processor.hasOutputData()).toBe(false);
    });
  });
});

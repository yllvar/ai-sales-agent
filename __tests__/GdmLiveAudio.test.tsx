import { jest, expect, describe, it, beforeEach } from '@jest/globals';

// Define a mock session object that the connect method will resolve to
const mockSession = {
  sendRealtimeInput: jest.fn(),
  close: jest.fn(),
};

// Create a mock connect function that we can spy on
const mockConnect = jest.fn().mockResolvedValue(mockSession);

// Mock the entire @google/genai library
jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    live: {
      connect: mockConnect,
    },
  })),
  Modality: { AUDIO: 'AUDIO' },
}));

import { html, fixture } from '@open-wc/testing';
import '../index.tsx';
import { GdmLiveAudio } from '../index.tsx';

interface ConnectOptions {
  config: {
    systemInstruction: {
      parts: Array<{ text: string }>;
    };
  };
}

describe('GdmLiveAudio', () => {
  beforeEach(() => {
    // Clear mock history before each test
    mockConnect.mockClear();
  });

  it('renders the component', async () => {
    const el = await fixture<GdmLiveAudio>(html`<gdm-live-audio></gdm-live-audio>`);
    await el.sessionInitializationPromise;
    expect(el).toBeDefined();
  });

  it('initializes the Gemini Live session with documentation context', async () => {
    const el = await fixture<GdmLiveAudio>(html`<gdm-live-audio></gdm-live-audio>`);
    await el.sessionInitializationPromise;

    expect(mockConnect).toHaveBeenCalledTimes(1);

    const connectOptions = mockConnect.mock.calls[0][0] as ConnectOptions;
    const systemInstruction = connectOptions.config.systemInstruction;

    expect(systemInstruction).toBeDefined();
    expect(systemInstruction.parts[0].text).toContain('SyncPOS is an AI-Powered Intelligent Operations Agent');
    expect(systemInstruction.parts[0].text.length).toBeGreaterThan(500);
  }, 10000); // 10-second timeout for this test

  it('starts and stops recording', async () => {
    const el = await fixture<GdmLiveAudio>(html`<gdm-live-audio></gdm-live-audio>`);
    await el.sessionInitializationPromise; // Ensure session is ready

    const startButton = el.shadowRoot!.querySelector('#startButton') as HTMLElement;
    const stopButton = el.shadowRoot!.querySelector('#stopButton') as HTMLElement;

    expect(el.isRecording).toBe(false);

    startButton.click();
    await el.updateComplete;

    expect(el.isRecording).toBe(true);

    (stopButton as HTMLButtonElement).disabled = false;
    stopButton.click();
    await el.updateComplete;

    expect(el.isRecording).toBe(false);
  });

  it('handles audio processing when the session is closed', async () => {
    const el = await fixture<GdmLiveAudio>(html`<gdm-live-audio></gdm-live-audio>`);
    await el.sessionInitializationPromise;

    const startButton = el.shadowRoot!.querySelector('#startButton') as HTMLElement;
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    startButton.click();
    await el.updateComplete;

    (el as any).session = null;

    const scriptProcessorNode = (el as any).scriptProcessorNode;
    if (scriptProcessorNode) {
      const mockAudioEvent = {
        inputBuffer: {
          getChannelData: () => new Float32Array(256),
        },
      };
      scriptProcessorNode.onaudioprocess(mockAudioEvent);
      expect(consoleWarnSpy).toHaveBeenCalledWith('Session is not available, skipping audio data send');
    }

    consoleWarnSpy.mockRestore();
  });
});

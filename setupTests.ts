// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import { jest } from '@jest/globals';

// Set a dummy API key for the GoogleGenAI client
process.env.GEMINI_API_KEY = 'test-api-key';

// Mock Web Audio API
class MockAudioContext {
  destination = {};
  currentTime = 0;
  baseLatency = 0;
  outputLatency = 0;
  sampleRate = 44100;
  state = 'running' as const;
  onstatechange = null;

  private createNode(node) {
    return { ...node, context: this };
  }

  createScriptProcessor = jest.fn(() => this.createNode({
    connect: jest.fn(),
    disconnect: jest.fn(),
    onaudioprocess: null,
  }));
  createGain = jest.fn(() => this.createNode({
    connect: jest.fn(),
    disconnect: jest.fn(),
    gain: { value: 0 }
  }));
  createMediaStreamSource = jest.fn(() => this.createNode({
    connect: jest.fn(),
    disconnect: jest.fn(),
  }));
  createBufferSource = jest.fn(() => this.createNode({
    connect: jest.fn(),
    disconnect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    addEventListener: jest.fn(),
    buffer: null,
  }));
  resume = jest.fn(() => Promise.resolve());
  close = jest.fn(() => Promise.resolve());
  createMediaElementSource = jest.fn();
  createMediaStreamDestination = jest.fn();
  createAnalyser = jest.fn(() => ({
    fftSize: 2048,
    frequencyBinCount: 1024,
    getByteFrequencyData: jest.fn(),
    getByteTimeDomainData: jest.fn(),
  }));
  createBiquadFilter = jest.fn();
  createBuffer = jest.fn();
  createChannelMerger = jest.fn();
  createChannelSplitter = jest.fn();
  createConstantSource = jest.fn();
  createConvolver = jest.fn();
  createDelay = jest.fn();
  createDynamicsCompressor = jest.fn();
  createIIRFilter = jest.fn();
  createOscillator = jest.fn();
  createPanner = jest.fn();
  createPeriodicWave = jest.fn();
  createStereoPanner = jest.fn();
  createWaveShaper = jest.fn();
  decodeAudioData = jest.fn();
  getOutputTimestamp = jest.fn();
  addEventListener = jest.fn();
  removeEventListener = jest.fn();
  dispatchEvent = jest.fn();
}

(global as any).AudioContext = jest.fn().mockImplementation(() => new MockAudioContext());

// Mock MediaDevices API
class MockMediaStreamTrack {
  stop = jest.fn();
}

class MockMediaStream {
  getTracks = jest.fn(() => [new MockMediaStreamTrack()]);
}

Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: jest.fn().mockImplementation(
      async (constraints?: MediaStreamConstraints): Promise<MediaStream> => {
        return new MockMediaStream() as any as MediaStream;
      }
    ),
  },
  writable: true,
});

// Mock WebSocket
class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState = MockWebSocket.OPEN;
  send = jest.fn();
  close = jest.fn();
  addEventListener = jest.fn();
  removeEventListener = jest.fn();
  dispatchEvent = jest.fn();
  onopen = null;
  onmessage = null;
  onerror = null;
  onclose = null;
}

(global as any).WebSocket = MockWebSocket;

// Mock Three.js WebGLRenderer
jest.mock('three', () => {
  const originalThree = jest.requireActual('three') as any;
  return {
    ...originalThree,
    WebGLRenderer: jest.fn().mockImplementation(() => ({
      setSize: jest.fn(),
      setPixelRatio: jest.fn(),
      render: jest.fn(),
      domElement: document.createElement('canvas'),
    })),
  };
});

jest.mock('three/addons/loaders/EXRLoader.js', () => ({ EXRLoader: jest.fn() }));
jest.mock('three/addons/postprocessing/EffectComposer.js', () => ({ EffectComposer: jest.fn() }));
jest.mock('three/addons/postprocessing/RenderPass.js', () => ({ RenderPass: jest.fn() }));
jest.mock('three/addons/postprocessing/ShaderPass.js', () => ({ ShaderPass: jest.fn() }));
jest.mock('three/addons/postprocessing/UnrealBloomPass.js', () => ({ UnrealBloomPass: jest.fn() }));
jest.mock('three/addons/shaders/FXAAShader.js', () => ({ FXAAShader: {} }));

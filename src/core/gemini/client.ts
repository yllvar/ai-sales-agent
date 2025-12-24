/**
 * Voice AI Sales Agent - Gemini Live API Client
 * 
 * Handles connection and communication with Gemini 2.5 Flash Live API
 */

import { GoogleGenAI, Modality } from '@google/genai';
import { EventEmitter } from 'events';
import { config } from '../../config';
import {
  GeminiSessionConfig,
  GeminiMessage,
  FunctionResponse,
} from '../../types';

export interface GeminiClientEvents {
  connected: () => void;
  message: (message: GeminiMessage) => void;
  audio: (data: string) => void;
  interrupted: () => void;
  error: (error: Error) => void;
  closed: (reason: string) => void;
  sessionResumption: (handle: string) => void;
  goAway: (timeLeft: number) => void;
}

export class GeminiLiveClient extends EventEmitter {
  private client: GoogleGenAI;
  private session: any = null;
  private isConnected: boolean = false;
  private resumptionHandle: string | null = null;

  constructor() {
    super();
    this.client = new GoogleGenAI({ apiKey: config.gemini.apiKey });
  }

  /**
   * Build session configuration
   */
  private buildSessionConfig(resumeHandle?: string | null): GeminiSessionConfig {
    return {
      model: config.gemini.model,
      config: {
        responseModalities: [Modality.AUDIO],
        enableAffectiveDialog: true,
        proactivity: {
          proactiveAudio: true,
        },
        thinkingConfig: {
          thinkingBudget: config.gemini.thinkingBudget,
          includeThoughts: true,
        },
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: config.gemini.voiceName,
            },
          },
          languageCode: 'en-US',
        },
        realtimeInputConfig: {
          automaticActivityDetection: {
            disabled: false,
            startOfSpeechSensitivity: config.vad.startSensitivity,
            endOfSpeechSensitivity: config.vad.endSensitivity,
            prefixPaddingMs: config.vad.prefixPaddingMs,
            silenceDurationMs: config.vad.silenceDurationMs,
          },
        },
        sessionResumption: resumeHandle ? { handle: resumeHandle } : undefined,
        contextWindowCompression: {
          slidingWindow: {},
        },
      } as any,
    };
  }

  /**
   * Connect to Gemini Live API
   */
  async connect(resumeHandle?: string | null): Promise<void> {
    if (this.isConnected) {
      console.warn('GeminiLiveClient: Already connected');
      return;
    }

    try {
      const sessionConfig = this.buildSessionConfig(resumeHandle);
      
      this.session = await this.client.live.connect({
        model: sessionConfig.model,
        config: sessionConfig.config as any,
        callbacks: {
          onopen: () => {
            this.isConnected = true;
            this.emit('connected');
            console.log('GeminiLiveClient: Connected to Gemini Live API');
          },
          onmessage: (message: any) => {
            this.handleMessage(message as GeminiMessage);
          },
          onerror: (error: ErrorEvent) => {
            console.error('GeminiLiveClient: Error:', error.message);
            this.emit('error', new Error(error.message));
          },
          onclose: (event: CloseEvent) => {
            this.isConnected = false;
            this.emit('closed', event.reason || 'Connection closed');
            console.log('GeminiLiveClient: Connection closed:', event.reason);
          },
        },
      });

      console.log('GeminiLiveClient: Session created');
    } catch (error) {
      console.error('GeminiLiveClient: Failed to connect:', error);
      throw error;
    }
  }

  /**
   * Handle incoming messages from Gemini
   */
  private handleMessage(message: GeminiMessage): void {
    this.emit('message', message);

    // Handle audio response
    if (message.serverContent?.modelTurn?.parts) {
      for (const part of message.serverContent.modelTurn.parts) {
        if (part.inlineData?.mimeType?.startsWith('audio/')) {
          this.emit('audio', part.inlineData.data);
        }
      }
    }

    // Handle interruption
    if (message.serverContent?.interrupted) {
      this.emit('interrupted');
    }

    // Handle session resumption update
    if (message.sessionResumptionUpdate?.resumable && message.sessionResumptionUpdate?.newHandle) {
      this.resumptionHandle = message.sessionResumptionUpdate.newHandle;
      this.emit('sessionResumption', this.resumptionHandle);
    }

    // Handle GoAway (connection about to close)
    if (message.goAway) {
      this.emit('goAway', message.goAway.timeLeft);
    }
  }

  /**
   * Send audio data to Gemini
   */
  async sendAudio(audioData: { data: string; mimeType: string }): Promise<void> {
    if (!this.isConnected || !this.session) {
      console.warn('GeminiLiveClient: Cannot send audio - not connected');
      return;
    }

    try {
      await this.session.sendRealtimeInput({
        audio: audioData,
      });
    } catch (error) {
      console.error('GeminiLiveClient: Failed to send audio:', error);
      throw error;
    }
  }

  /**
   * Send text message to Gemini
   */
  async sendText(text: string): Promise<void> {
    if (!this.isConnected || !this.session) {
      console.warn('GeminiLiveClient: Cannot send text - not connected');
      return;
    }

    try {
      await this.session.sendClientContent({
        turns: { role: 'user', parts: [{ text }] },
        turnComplete: true,
      });
    } catch (error) {
      console.error('GeminiLiveClient: Failed to send text:', error);
      throw error;
    }
  }

  /**
   * Send tool response to Gemini
   */
  async sendToolResponse(responses: FunctionResponse[]): Promise<void> {
    if (!this.isConnected || !this.session) {
      console.warn('GeminiLiveClient: Cannot send tool response - not connected');
      return;
    }

    try {
      await this.session.sendToolResponse({
        functionResponses: responses,
      });
    } catch (error) {
      console.error('GeminiLiveClient: Failed to send tool response:', error);
      throw error;
    }
  }

  /**
   * Signal activity start (for manual VAD)
   */
  async signalActivityStart(): Promise<void> {
    if (!this.isConnected || !this.session) {
      return;
    }

    try {
      await this.session.sendRealtimeInput({
        activityStart: {},
      });
    } catch (error) {
      console.error('GeminiLiveClient: Failed to signal activity start:', error);
    }
  }

  /**
   * Signal activity end (for manual VAD)
   */
  async signalActivityEnd(): Promise<void> {
    if (!this.isConnected || !this.session) {
      return;
    }

    try {
      await this.session.sendRealtimeInput({
        activityEnd: {},
      });
    } catch (error) {
      console.error('GeminiLiveClient: Failed to signal activity end:', error);
    }
  }

  /**
   * Disconnect from Gemini
   */
  async disconnect(): Promise<void> {
    if (this.session) {
      try {
        this.session.close();
      } catch (error) {
        console.error('GeminiLiveClient: Error closing session:', error);
      }
      this.session = null;
    }
    this.isConnected = false;
  }

  /**
   * Check if connected
   */
  get connected(): boolean {
    return this.isConnected;
  }

  /**
   * Get current resumption handle
   */
  getResumptionHandle(): string | null {
    return this.resumptionHandle;
  }
}

export default GeminiLiveClient;

/* tslint:disable */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {GoogleGenAI, LiveServerMessage, Modality, Session} from '@google/genai';
import {LitElement, css, html} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {createBlob, decode, decodeAudioData} from './utils';
import './visual-3d';

@customElement('gdm-live-audio')
export class GdmLiveAudio extends LitElement {
  @state() isRecording = false;
  @state() status = '';
  @state() error = '';

  private client: GoogleGenAI | null = null;
  private session: Session | null = null;
  private lastErrorTime: number = 0;
  private inputAudioContext = new (window.AudioContext ||
    (window as any).webkitAudioContext)({sampleRate: 16000});
  private outputAudioContext = new (window.AudioContext ||
    (window as any).webkitAudioContext)({sampleRate: 24000});
  @state() inputNode = this.inputAudioContext.createGain();
  @state() outputNode = this.outputAudioContext.createGain();
  private nextStartTime = 0;
  private mediaStream: MediaStream | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private scriptProcessorNode: ScriptProcessorNode | null = null;
  private sources = new Set<AudioBufferSourceNode>();

  static styles = css`
    #status {
      position: absolute;
      bottom: 5vh;
      left: 0;
      right: 0;
      z-index: 10;
      text-align: center;
    }

    .controls {
      z-index: 10;
      position: absolute;
      bottom: 10vh;
      left: 0;
      right: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      gap: 10px;

      button {
        outline: none;
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: white;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.1);
        width: 64px;
        height: 64px;
        cursor: pointer;
        font-size: 24px;
        padding: 0;
        margin: 0;

        &:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      }

      button[disabled] {
        display: none;
      }
    }
  `;

  constructor() {
    super();
    process.on('warning', e => console.warn('Process warning:', e));

    if (global.gc) console.log('GC exposed');
    else console.warn('GC not available');

    // Enhanced memory management
    setInterval(() => {
      const mem = process.memoryUsage();
      console.log(`Memory: ${Math.round(mem.heapUsed/1024/1024)}MB used of ${Math.round(mem.heapTotal/1024/1024)}MB`);
      
      if (mem.heapUsed > 10000000) { // ~10MB
        console.log('Triggering GC');
        global.gc?.();
      }
    }, 30000);

    // Audio buffer optimization
    process.on('SIGUSR2', () => {
      console.log('Manual GC triggered');
      global.gc?.();
    });

    this.initClient();
  }

  private initAudio() {
    if (this.outputAudioContext) {
      this.nextStartTime = this.outputAudioContext.currentTime;
    }
  }

  private async initClient() {
    this.initAudio();

    // Try to get API key from environment variables
    const apiKey = (window as any).process?.env?.GEMINI_API_KEY || '';
    if (!apiKey) {
      console.error('GEMINI_API_KEY is not set');
      return;
    }

    this.client = new GoogleGenAI({
      apiKey,
    });

    if (this.outputNode && this.outputAudioContext) {
      this.outputNode.connect(this.outputAudioContext.destination);
    }

    this.initSession();
  }

  private async initSession() {
    if (!this.client) {
      console.error('Client is not initialized');
      return;
    }

    const model = 'gemini-2.5-flash-native-audio-preview-09-2025';

    try {
      this.session = await this.client.live.connect({
        model: model,
        callbacks: {
          onopen: () => {
            this.updateStatus('Opened');
          },
          onerror: (e: ErrorEvent) => {
            this.updateError(e.message);
            this.session = null; // Set session to null on error
          },
          onclose: (e: CloseEvent) => {
            this.updateStatus('Close:' + e.reason);
            this.session = null; // Set session to null on close
          },
          onmessage: async (message: LiveServerMessage) => {
            const audio =
              message.serverContent?.modelTurn?.parts[0]?.inlineData;

            if (audio && this.outputAudioContext) {
              this.nextStartTime = Math.max(
                this.nextStartTime,
                this.outputAudioContext.currentTime,
              );

              const audioBuffer = await decodeAudioData(
                decode(audio.data),
                this.outputAudioContext,
                24000,
                1,
              );
              if (this.outputAudioContext) {
                const source = this.outputAudioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(this.outputNode);
                source.addEventListener('ended', () => {
                  this.sources.delete(source);
                });

                source.start(this.nextStartTime);
                this.nextStartTime = this.nextStartTime + audioBuffer.duration;
                this.sources.add(source);
              }
            }

            const interrupted = message.serverContent?.interrupted;
            if (interrupted) {
              for (const source of this.sources.values()) {
                source.stop();
                this.sources.delete(source);
              }
              this.nextStartTime = 0;
            }
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {prebuiltVoiceConfig: {voiceName: 'Zubenelgenubi'}},
            languageCode: 'en-US'
          },
        },
      });
    } catch (e) {
      console.error(e);
    }
  }

  private updateStatus(msg: string) {
    this.status = msg;
  }

  private updateError(msg: string) {
    this.error = msg;
  }

  private async startRecording() {
    if (this.isRecording) {
      return;
    }

    if (this.inputAudioContext) {
      this.inputAudioContext.resume();
    }
    this.lastErrorTime = 0; // Reset error time when starting recording

    this.updateStatus('Requesting microphone access...');

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });

      this.updateStatus('Microphone access granted. Starting capture...');

      if (this.inputAudioContext && this.mediaStream) {
        this.sourceNode = this.inputAudioContext.createMediaStreamSource(
          this.mediaStream,
        );
        if (this.sourceNode && this.inputNode) {
          this.sourceNode.connect(this.inputNode);
        }
      }

      if (this.inputAudioContext) {
        const bufferSize = 256;
        this.scriptProcessorNode = this.inputAudioContext.createScriptProcessor(
          bufferSize,
          1,
          1,
        );
      }

      // Store reference to the callback so we can clear it later
      const audioProcessCallback = (audioProcessingEvent: any) => {
        // Double-check recording state
        if (!this.isRecording) return;
        
        // Check if session exists before sending data
        if (!this.session) {
          if (!this.lastErrorTime || Date.now() - this.lastErrorTime > 5000) {
            console.warn('Session is not available, skipping audio data send');
            this.lastErrorTime = Date.now();
          }
          return;
        }

        // Try to send data, but catch any WebSocket errors
        try {
          const inputBuffer = audioProcessingEvent.inputBuffer;
          const pcmData = inputBuffer.getChannelData(0);
          if (this.session) {
            this.session.sendRealtimeInput({media: createBlob(pcmData)});
          }
        } catch (error) {
          // Log the error less frequently to avoid console spam
          if (!this.lastErrorTime || Date.now() - this.lastErrorTime > 5000) {
            console.warn('Failed to send audio data to session:', error.message);
            this.lastErrorTime = Date.now();
          }
        }
      };
      
      if (this.scriptProcessorNode) {
        this.scriptProcessorNode.onaudioprocess = audioProcessCallback;
      }

      if (this.sourceNode && this.scriptProcessorNode) {
        this.sourceNode.connect(this.scriptProcessorNode);
        this.scriptProcessorNode.connect(this.inputAudioContext.destination);
      }

      this.isRecording = true;
      this.updateStatus('🔴 Recording... Capturing PCM chunks.');
    } catch (err) {
      console.error('Error starting recording:', err);
      this.updateStatus(`Error: ${err.message}`);
      this.stopRecording();
    }
  }

  private stopRecording() {
    if (!this.isRecording && !this.mediaStream && !this.inputAudioContext)
      return;

    this.updateStatus('Stopping recording...');

    // Immediately set recording state to false to stop audio processing
    this.isRecording = false;
    this.lastErrorTime = 0; // Reset error time when stopping recording

    // Immediately disconnect audio nodes to prevent further processing
    if (this.scriptProcessorNode) {
      this.scriptProcessorNode.onaudioprocess = null;
      this.scriptProcessorNode.disconnect();
      this.scriptProcessorNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }

    // Stop media tracks
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    // Clear session reference
    this.session = null;

    this.updateStatus('Recording stopped. Click Start to begin again.');
  }

  private async reset() {
    if (this.session) {
      this.session.close();
    }
    this.session = null; // Set session to null after closing
    this.lastErrorTime = 0; // Reset error time when resetting session
    await this.initSession();
    this.updateStatus('Session cleared.');
  }

  render() {
    return html`
      <div>
        <div class="controls">
          <button
            id="resetButton"
            @click=${this.reset}
            ?disabled=${this.isRecording}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              height="40px"
              viewBox="0 -960 960 960"
              width="40px"
              fill="#ffffff">
              <path
                d="M480-160q-134 0-227-93t-93-227q0-134 93-227t227-93q69 0 132 28.5T720-690v-110h80v280H520v-80h168q-32-56-87.5-88T480-720q-100 0-170 70t-70 170q0 100 70 170t170 70q77 0 139-44t87-116h84q-28 106-114 173t-196 67Z" />
            </svg>
          </button>
          <button
            id="startButton"
            @click=${this.startRecording}
            ?disabled=${this.isRecording}>
            <svg
              viewBox="0 0 100 100"
              width="32px"
              height="32px"
              fill="#c80000"
              xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="50" />
            </svg>
          </button>
          <button
            id="stopButton"
            @click=${this.stopRecording}
            ?disabled=${!this.isRecording}>
            <svg
              viewBox="0 0 100 100"
              width="32px"
              height="32px"
              fill="#000000"
              xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="100" height="100" rx="15" />
            </svg>
          </button>
        </div>

        <div id="status"> ${this.error} </div>
        <gdm-live-audio-visuals-3d
          .inputNode=${this.inputNode}
          .outputNode=${this.outputNode}></gdm-live-audio-visuals-3d>
      </div>
    `;
  }
}

/**
 * Voice AI Sales Agent - Twilio Call Handler
 * 
 * Handles incoming Twilio calls and media streams
 */

import { Request, Response } from 'express';
import WebSocket from 'ws';
import { EventEmitter } from 'events';
import { TwilioCallEvent, TwilioMediaMessage } from '../../types';
import { processTwilioToGemini, processGeminiToTwilio } from '../audio/processor';

export interface TwilioHandlerEvents {
  callStarted: (callSid: string, from: string, to: string) => void;
  callEnded: (callSid: string) => void;
  audioReceived: (callSid: string, audioData: { data: string; mimeType: string }) => void;
  error: (callSid: string, error: Error) => void;
}

export class TwilioCallHandler extends EventEmitter {
  private activeStreams: Map<string, WebSocket> = new Map();
  private streamToCallMap: Map<string, string> = new Map();

  constructor() {
    super();
  }

  /**
   * Generate TwiML response for incoming calls
   */
  generateTwiML(streamUrl: string): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${streamUrl}">
      <Parameter name="aCustomParameter" value="aCustomValue" />
    </Stream>
  </Connect>
</Response>`;
  }

  /**
   * Handle incoming voice webhook
   */
  handleVoiceWebhook(req: Request, res: Response, streamUrl: string): void {
    const callEvent: TwilioCallEvent = {
      CallSid: req.body.CallSid,
      AccountSid: req.body.AccountSid,
      From: req.body.From,
      To: req.body.To,
      CallStatus: req.body.CallStatus,
      Direction: req.body.Direction,
    };

    console.log(`TwilioHandler: Incoming call from ${callEvent.From} to ${callEvent.To}`);
    
    this.emit('callStarted', callEvent.CallSid, callEvent.From, callEvent.To);

    // Respond with TwiML to start media stream
    res.type('text/xml');
    res.send(this.generateTwiML(streamUrl));
  }

  /**
   * Handle call status webhook
   */
  handleStatusWebhook(req: Request, res: Response): void {
    const callSid = req.body.CallSid;
    const callStatus = req.body.CallStatus;

    console.log(`TwilioHandler: Call ${callSid} status: ${callStatus}`);

    if (callStatus === 'completed' || callStatus === 'failed' || callStatus === 'busy' || callStatus === 'no-answer') {
      this.emit('callEnded', callSid);
    }

    res.sendStatus(200);
  }

  /**
   * Handle WebSocket media stream connection
   */
  handleMediaStream(ws: WebSocket): void {
    let streamSid: string | null = null;
    let callSid: string | null = null;

    ws.on('message', (data: Buffer) => {
      try {
        const message: TwilioMediaMessage = JSON.parse(data.toString());

        switch (message.event) {
          case 'connected':
            console.log('TwilioHandler: Media stream connected');
            break;

          case 'start':
            if (message.start) {
              streamSid = message.start.streamSid;
              callSid = message.start.callSid;
              
              this.activeStreams.set(streamSid, ws);
              this.streamToCallMap.set(streamSid, callSid);
              
              console.log(`TwilioHandler: Stream started - StreamSid: ${streamSid}, CallSid: ${callSid}`);
            }
            break;

          case 'media':
            if (message.media && streamSid && callSid) {
              // Convert Twilio audio to Gemini format
              const geminiAudio = processTwilioToGemini(message.media.payload);
              this.emit('audioReceived', callSid, geminiAudio);
            }
            break;

          case 'stop':
            console.log(`TwilioHandler: Stream stopped - StreamSid: ${streamSid}`);
            if (streamSid) {
              this.activeStreams.delete(streamSid);
              if (callSid) {
                this.emit('callEnded', callSid);
              }
              this.streamToCallMap.delete(streamSid);
            }
            break;

          case 'mark':
            // Mark events can be used for synchronization
            console.log(`TwilioHandler: Mark received - ${message.mark?.name}`);
            break;
        }
      } catch (error) {
        console.error('TwilioHandler: Error processing message:', error);
        if (callSid) {
          this.emit('error', callSid, error as Error);
        }
      }
    });

    ws.on('close', () => {
      console.log('TwilioHandler: WebSocket closed');
      if (streamSid) {
        this.activeStreams.delete(streamSid);
        if (callSid) {
          this.emit('callEnded', callSid);
        }
        this.streamToCallMap.delete(streamSid);
      }
    });

    ws.on('error', (error) => {
      console.error('TwilioHandler: WebSocket error:', error);
      if (callSid) {
        this.emit('error', callSid, error);
      }
    });
  }

  /**
   * Send audio to Twilio stream
   */
  sendAudioToStream(callSid: string, geminiAudioData: string): void {
    // Find the stream for this call
    for (const [streamSid, mappedCallSid] of this.streamToCallMap.entries()) {
      if (mappedCallSid === callSid) {
        const ws = this.activeStreams.get(streamSid);
        if (ws && ws.readyState === WebSocket.OPEN) {
          // Convert Gemini audio to Twilio format
          const twilioPayload = processGeminiToTwilio(geminiAudioData);
          
          const mediaMessage = {
            event: 'media',
            streamSid: streamSid,
            media: {
              payload: twilioPayload,
            },
          };
          
          ws.send(JSON.stringify(mediaMessage));
        }
        break;
      }
    }
  }

  /**
   * Send mark to Twilio stream (for synchronization)
   */
  sendMarkToStream(callSid: string, markName: string): void {
    for (const [streamSid, mappedCallSid] of this.streamToCallMap.entries()) {
      if (mappedCallSid === callSid) {
        const ws = this.activeStreams.get(streamSid);
        if (ws && ws.readyState === WebSocket.OPEN) {
          const markMessage = {
            event: 'mark',
            streamSid: streamSid,
            mark: {
              name: markName,
            },
          };
          
          ws.send(JSON.stringify(markMessage));
        }
        break;
      }
    }
  }

  /**
   * Clear audio buffer for a call (on interruption)
   */
  clearStreamBuffer(callSid: string): void {
    for (const [streamSid, mappedCallSid] of this.streamToCallMap.entries()) {
      if (mappedCallSid === callSid) {
        const ws = this.activeStreams.get(streamSid);
        if (ws && ws.readyState === WebSocket.OPEN) {
          const clearMessage = {
            event: 'clear',
            streamSid: streamSid,
          };
          
          ws.send(JSON.stringify(clearMessage));
        }
        break;
      }
    }
  }

  /**
   * Check if a call has an active stream
   */
  hasActiveStream(callSid: string): boolean {
    for (const mappedCallSid of this.streamToCallMap.values()) {
      if (mappedCallSid === callSid) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get count of active streams
   */
  getActiveStreamCount(): number {
    return this.activeStreams.size;
  }

  /**
   * Close all active streams
   */
  closeAllStreams(): void {
    for (const ws of this.activeStreams.values()) {
      ws.close();
    }
    this.activeStreams.clear();
    this.streamToCallMap.clear();
  }
}

export default TwilioCallHandler;

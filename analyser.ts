/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/**
 * Analyser class for live audio visualisation.
 */
export class Analyser {
  private analyser: AnalyserNode;
  private frequencyBufferLength = 0;
  private timeDomainBufferLength = 0;
  private _frequencyData: Uint8Array;
  private _timeDomainData: Uint8Array;

  constructor(node: AudioNode) {
    this.analyser = node.context.createAnalyser();
    this.analyser.fftSize = 2048; // Higher resolution for waveforms
    this.frequencyBufferLength = this.analyser.frequencyBinCount;
    this.timeDomainBufferLength = this.analyser.fftSize;
    this._frequencyData = new Uint8Array(this.frequencyBufferLength);
    this._timeDomainData = new Uint8Array(this.timeDomainBufferLength);
    node.connect(this.analyser);
  }

  update() {
    this.analyser.getByteFrequencyData(this._frequencyData);
    this.analyser.getByteTimeDomainData(this._timeDomainData);
  }

  get frequencyData() {
    return this._frequencyData;
  }

  get timeDomainData() {
    return this._timeDomainData;
  }

  // Legacy compatibility
  get data() {
    return this._frequencyData;
  }
}

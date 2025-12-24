/**
 * Voice AI Sales Agent - VAD Manager
 * 
 * Dynamic Voice Activity Detection management with conversation-aware presets
 */

import { EventEmitter } from 'events';
import { VAD_PRESETS } from '../gemini/session-config';
import { ConversationStage } from '../../types';

export interface VADConfig {
  startOfSpeechSensitivity: string;
  endOfSpeechSensitivity: string;
  prefixPaddingMs: number;
  silenceDurationMs: number;
}

export interface VADMetrics {
  speechStartCount: number;
  speechEndCount: number;
  interruptionCount: number;
  falsePositiveCount: number;
  averageSpeechDuration: number;
  lastSpeechDuration: number;
}

export interface VADManagerEvents {
  configChanged: (config: VADConfig) => void;
  speechStart: () => void;
  speechEnd: (duration: number) => void;
  interrupted: () => void;
  noiseDetected: () => void;
}

/**
 * VADManager handles dynamic VAD configuration based on conversation context
 */
export class VADManager extends EventEmitter {
  private currentConfig: VADConfig;
  private currentStage: ConversationStage = 'greeting';
  private metrics: VADMetrics;
  private speechStartTime: number | null = null;
  private noiseThreshold: number = 3; // False positives before switching to noisy preset
  private recentFalsePositives: number = 0;
  private falsePositiveWindow: number = 30000; // 30 second window
  private lastFalsePositiveTime: number = 0;

  constructor(initialConfig?: Partial<VADConfig>) {
    super();
    
    this.currentConfig = {
      ...VAD_PRESETS.default,
      ...initialConfig,
    };
    
    this.metrics = {
      speechStartCount: 0,
      speechEndCount: 0,
      interruptionCount: 0,
      falsePositiveCount: 0,
      averageSpeechDuration: 0,
      lastSpeechDuration: 0,
    };
  }

  /**
   * Get current VAD configuration
   */
  getConfig(): VADConfig {
    return { ...this.currentConfig };
  }

  /**
   * Get current metrics
   */
  getMetrics(): VADMetrics {
    return { ...this.metrics };
  }

  /**
   * Update VAD configuration based on conversation stage
   */
  updateForStage(stage: ConversationStage): void {
    this.currentStage = stage;
    
    let newConfig: VADConfig;
    
    switch (stage) {
      case 'greeting':
        // Standard settings for greeting
        newConfig = { ...VAD_PRESETS.default };
        break;
        
      case 'discovery':
        // More sensitive to catch all customer input
        newConfig = { ...VAD_PRESETS.quiet };
        break;
        
      case 'presentation':
        // Less sensitive - agent is speaking more
        newConfig = {
          ...VAD_PRESETS.default,
          silenceDurationMs: 300, // Allow longer pauses
        };
        break;
        
      case 'objection_handling':
        // Very patient - allow customer to fully express concerns
        newConfig = { ...VAD_PRESETS.objectionHandling };
        break;
        
      case 'closing':
        // Quick response for closing questions
        newConfig = { ...VAD_PRESETS.closing };
        break;
        
      case 'follow_up':
        // Standard settings for follow-up
        newConfig = { ...VAD_PRESETS.default };
        break;
        
      default:
        newConfig = { ...VAD_PRESETS.default };
    }
    
    // Apply noise adjustment if needed
    if (this.recentFalsePositives >= this.noiseThreshold) {
      newConfig = this.applyNoiseAdjustment(newConfig);
    }
    
    this.setConfig(newConfig);
  }

  /**
   * Apply noise environment adjustment to config
   */
  private applyNoiseAdjustment(config: VADConfig): VADConfig {
    return {
      ...config,
      startOfSpeechSensitivity: 'START_SENSITIVITY_LOW',
      prefixPaddingMs: Math.max(config.prefixPaddingMs, 100),
      silenceDurationMs: Math.max(config.silenceDurationMs, 300),
    };
  }

  /**
   * Set VAD configuration directly
   */
  setConfig(config: Partial<VADConfig>): void {
    const newConfig = {
      ...this.currentConfig,
      ...config,
    };
    
    // Only emit if config actually changed
    if (JSON.stringify(newConfig) !== JSON.stringify(this.currentConfig)) {
      this.currentConfig = newConfig;
      this.emit('configChanged', this.currentConfig);
      console.log(`VADManager: Config updated for stage ${this.currentStage}:`, this.currentConfig);
    }
  }

  /**
   * Apply a preset
   */
  applyPreset(presetName: keyof typeof VAD_PRESETS): void {
    const preset = VAD_PRESETS[presetName];
    if (preset) {
      this.setConfig(preset);
    }
  }

  /**
   * Record speech start event
   */
  recordSpeechStart(): void {
    this.speechStartTime = Date.now();
    this.metrics.speechStartCount++;
    this.emit('speechStart');
  }

  /**
   * Record speech end event
   */
  recordSpeechEnd(): void {
    if (this.speechStartTime) {
      const duration = Date.now() - this.speechStartTime;
      this.metrics.speechEndCount++;
      this.metrics.lastSpeechDuration = duration;
      
      // Update average
      const totalDuration = this.metrics.averageSpeechDuration * (this.metrics.speechEndCount - 1) + duration;
      this.metrics.averageSpeechDuration = totalDuration / this.metrics.speechEndCount;
      
      this.speechStartTime = null;
      this.emit('speechEnd', duration);
      
      // Check for very short speech (potential false positive)
      if (duration < 200) {
        this.recordFalsePositive();
      }
    }
  }

  /**
   * Record interruption event
   */
  recordInterruption(): void {
    this.metrics.interruptionCount++;
    this.emit('interrupted');
    
    // If too many interruptions, adjust sensitivity
    if (this.metrics.interruptionCount > 5) {
      this.adjustForFrequentInterruptions();
    }
  }

  /**
   * Record false positive (noise detected as speech)
   */
  recordFalsePositive(): void {
    const now = Date.now();
    
    // Reset counter if outside window
    if (now - this.lastFalsePositiveTime > this.falsePositiveWindow) {
      this.recentFalsePositives = 0;
    }
    
    this.recentFalsePositives++;
    this.lastFalsePositiveTime = now;
    this.metrics.falsePositiveCount++;
    
    // Switch to noisy preset if too many false positives
    if (this.recentFalsePositives >= this.noiseThreshold) {
      console.log('VADManager: Switching to noisy environment preset');
      this.emit('noiseDetected');
      this.updateForStage(this.currentStage); // Re-apply with noise adjustment
    }
  }

  /**
   * Adjust for frequent interruptions
   */
  private adjustForFrequentInterruptions(): void {
    // Make end-of-speech less sensitive to reduce premature responses
    this.setConfig({
      endOfSpeechSensitivity: 'END_SENSITIVITY_LOW',
      silenceDurationMs: Math.min(this.currentConfig.silenceDurationMs + 100, 500),
    });
  }

  /**
   * Get recommended config for current context
   */
  getRecommendedConfig(): VADConfig {
    // Base on current stage
    let config = this.getConfigForStage(this.currentStage);
    
    // Adjust for noise if needed
    if (this.recentFalsePositives >= this.noiseThreshold) {
      config = this.applyNoiseAdjustment(config);
    }
    
    return config;
  }

  /**
   * Get config for a specific stage
   */
  private getConfigForStage(stage: ConversationStage): VADConfig {
    switch (stage) {
      case 'objection_handling':
        return { ...VAD_PRESETS.objectionHandling };
      case 'closing':
        return { ...VAD_PRESETS.closing };
      case 'discovery':
        return { ...VAD_PRESETS.quiet };
      default:
        return { ...VAD_PRESETS.default };
    }
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      speechStartCount: 0,
      speechEndCount: 0,
      interruptionCount: 0,
      falsePositiveCount: 0,
      averageSpeechDuration: 0,
      lastSpeechDuration: 0,
    };
    this.recentFalsePositives = 0;
  }

  /**
   * Get current stage
   */
  getCurrentStage(): ConversationStage {
    return this.currentStage;
  }
}

export default VADManager;

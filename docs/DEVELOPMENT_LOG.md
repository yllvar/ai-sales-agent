# SyncPOS Development Log

**Project:** SyncPOS - Modern Point-of-Sale System  
**Purpose:** Track development progress, bugs discovered, solutions implemented, and lessons learned.

---

## 📅 2025-12-14 - Gemini Live Voice Agent Integration

### Session Summary
Integrated Gemini Live API for real-time voice conversations, creating a specialized syncPOS AI voice assistant.

### Features Implemented

#### 1. GeminiLive Component (`components/gemini/GeminiLive.tsx`)
- Real-time bidirectional audio streaming with Gemini Live API
- AudioWorkletNode for modern, non-blocking audio capture
- Audio resampling from browser rate (44.1kHz/48kHz) to 16kHz for API
- Proper cleanup on unmount

#### 2. AudioOrb3D Visualizer (`components/gemini/AudioOrb3D.tsx`)
- Three.js-based 3D orb with audio-reactive animations
- EXR environment mapping for realistic reflections
- Container-based sizing (not viewport) for embedding
- Post-processing effects (bloom, noise)

#### 3. Agent Configuration (`lib/gemini/agent-config.ts`)
- Voice: **Enceladus** (professional, clear speaking style)
- Comprehensive system instruction constraining agent to:
  - syncPOS product knowledge
  - Business consultation for retail & F&B
  - Point-of-sale operations only
- Polite redirection for off-topic queries

#### 4. Landing Page Integration (`components/landing-page/gemini-live-showcase.tsx`)
- Matching hero video dimensions (16:9, max-w-5xl)
- Gradient accents and decorative separators
- Lazy loading via `next/dynamic`

### Bugs Discovered & Fixed

| Bug | Cause | Solution |
|-----|-------|----------|
| Audio callback not firing | React closure issue with `isRecording` state | Used `useRef` (`isRecordingRef`) instead of state in callbacks |
| 3D orb not centered | Using viewport dimensions instead of container | Switched to `ResizeObserver` + `getBoundingClientRect()` |
| TypeScript Uint8Array error | Strict mode type incompatibility with Web Audio API | Used `as unknown as Uint8Array<ArrayBuffer>` cast |
| webpack cache corruption | Dev server file changes during editing | Clear `.next` folder before build |
| Missing closing JSX tag | Incomplete edit during feature removal | Fixed component structure |

### Test Coverage Added

| Test File | Tests | Coverage |
|-----------|-------|----------|
| `gemini-live.test.tsx` | 11 | Rendering, controls, accessibility, layout |
| `audio-orb-3d.test.tsx` | 6 | Rendering, initialization, cleanup |
| `gemini-live-showcase.test.tsx` | 15 | Layout, styling, responsive |

**Total: 34 new tests, all passing**

### Technical Decisions

1. **AudioWorkletNode over ScriptProcessorNode**
   - ScriptProcessorNode is deprecated
   - AudioWorkletNode runs in separate thread (non-blocking)
   - Better performance for real-time audio

2. **Container-based 3D Rendering**
   - Original used `window.innerWidth/Height`
   - Changed to `ResizeObserver` + container dimensions
   - Allows proper embedding in any parent container

3. **Client-side API Key**
   - Using `NEXT_PUBLIC_GEMINI_API_KEY` for demo
   - Production should use backend proxy for security

4. **System Instruction Approach**
   - Detailed persona + strict topic boundaries
   - Example interactions for consistency
   - Clear redirection phrasing for off-topic queries

### Files Created/Modified

**New Files:**
- `lib/gemini/agent-config.ts`
- `lib/gemini/utils.ts`
- `lib/gemini/shaders.ts`
- `lib/gemini/analyser.ts`
- `components/gemini/GeminiLive.tsx`
- `components/gemini/AudioOrb3D.tsx`
- `components/landing-page/gemini-live-showcase.tsx`
- `public/audio-worklet-processor.js`
- `public/gemini/piz_compressed.exr`
- `app/gemini-testing/page.tsx`
- `.agent/workflows/gemini-live-audio.md`
- `__tests__/unit/components/gemini/*.test.tsx`
- `__tests__/unit/components/landing-page/gemini-live-showcase.test.tsx`

**Modified Files:**
- `app/page.tsx` - Added GeminiLiveShowcase
- `tsconfig.json` - Excluded audio-orb reference folder
- `package.json` - Added dependencies

### Dependencies Added
- `three` - 3D rendering
- `@google/genai` - Gemini API client
- (Already had `@ai-sdk/google` for text chat)

### Deployment
- ✅ Build succeeded
- ✅ Pushed to GitHub (commit `847ae46`)
- ✅ Deployed to Vercel production

---

## 📅 2025-12-14 02:04 AM - Categories API Fix

### Session Summary
Fixed Zod validation errors in Categories API and improved mobile UX for CategoryManager.

### Bugs Discovered & Fixed

| Bug | Cause | Solution |
|-----|-------|----------|
| Categories API 400 error | Zod schema rejected `null` for icon field | Changed to `z.string().nullable().optional()` |
| Edit/Delete buttons not visible on mobile | ButtonGroup hidden on touch devices | Made buttons always visible with proper spacing |

### Test Coverage Added
- 22 unit tests for Categories API
- 30 unit tests for CategoryManager component

---

## 📋 Known Issues (Not Yet Fixed)

1. **Receipt Printing**: Button exists but does nothing
2. **Sentry Config**: Deprecation warnings (should migrate to instrumentation file)
3. **Console.logs**: Multiple instances in production code
4. **Production Testing Checklist**: Not completed

---

## 🎓 Lessons Learned

### React + Audio API
- Always use `useRef` for values accessed in callbacks to avoid stale closures
- `AudioWorkletNode` requires the processor file in `public/` directory
- Sample rate mismatch requires explicit resampling

### Three.js in React
- Use `ResizeObserver` instead of window events for container-aware rendering
- Clean up Three.js resources (geometry, materials, renderer) on unmount
- Limit pixel ratio for performance: `Math.min(window.devicePixelRatio, 2)`

### Gemini Live API
- System instruction can effectively constrain the model's responses
- Voice selection affects personality perception
- Real-time audio requires careful buffer management

---

**Document Version:** 1.0  
**Last Updated:** 2025-12-14 11:45 AM

---

## 📅 2025-12-21 - Voice Onboarding Agent Integration

### Session Summary
Implemented "Rina", an AI Voice Onboarding Agent that guides users through plan selection. Features a 1-click "Talk with Rina" experience, direct Gemini Live integration, and business information capture.

### Features Implemented

#### 1. VoiceOnboardingModalDirect (`components/landing-page/voice-onboarding/VoiceOnboardingModalDirect.tsx`)
- Simplified 1-click experience (no intro screen)
- "Talk with Rina" button immediately activates voice
- Premium dark theme matching Gemini UI
- Modal with Glassmorphism design

#### 2. OnboardingGeminiLive Configuration
- Used proven `GeminiLive` component architecture
- Configured with `GEMINI_LIVE_CONFIG` (Model: `gemini-2.5-flash-native-audio-preview-09-2025`)
- Audio-only modality for faster response
- Single instance architecture (removed conflicting showcase)

#### 3. Lead Capture System
- `LeadCaptureForm` for collecting email/phone
- Trial start callback integration
- Business info extraction support

### Bugs Discovered & Fixed

| Bug | Cause | Solution |
|-----|-------|----------|
| **Silent Audio** (`maxAmp=0`) | Two `GeminiLive` instances competing for microphone (modal + landing page showcase) | Removed `GeminiLiveShowcase` from landing page to ensure single source of truth |
| **Session Closed Immediately** | Configuration mismatch (wrong model & modality) | Updated to use `gemini-2.5-flash-native-audio-preview-09-2025` and AUDIO-only modality |
| **Audio Playback Issues** | Deprecated `ScriptProcessorNode` | Migrated to `AudioWorkletNode` and `decodeAudioData` |
| **Modal UI Glitches** | Missing height on container | Added fixed height (`h-[400px]`) to container |
| **TypeScript Errors** | Missing props in interface | Added `onTrialStart` to `VoiceOnboardingModalDirectProps` |

### Technical Decisions

1.  **Single Audio Source**
    *   Removed `GeminiLiveShowcase` from the landing page
    *   Ensures no microphone conflicts or audio context race conditions

2.  **Direct Voice Modal**
    *   Replaced multi-step wizard (Intro -> Connect -> Talk) with direct access
    *   Reduces friction and improves conversion

3.  **Unified Component Architecture**
    *   Leveraged the robust `GeminiLive` component instead of maintaining a separate fork
    *   Ensures consistent behavior and easier maintenance

### Deployment
- ✅ Build succeeded
- ✅ Pushed to GitHub
- ✅ Deployed to Vercel production

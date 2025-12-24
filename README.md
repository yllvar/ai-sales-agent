<div align="center">
  <h1>Vite + Lit Audio Orb</h1>
  <p>A real-time speech recognition application using Google Gemini API with 3D audio visualization, built with Vite and Lit.</p>
</div>

# 🚀 Audio Orb

This project is a standalone web component that demonstrates real-time, two-way audio streaming with the Google Gemini API. It features a 3D audio-reactive visualization built with Three.js.

## 🏗️ Project Structure

```
/
├── __mocks__/             # Jest mocks
├── __tests__/              # Jest unit tests
├── cypress/                # Cypress E2E tests
├── node_modules/           # Project dependencies
├── public/                 # Static assets (e.g., 3D textures)
├── .env.local              # Local environment variables (GEMINI_API_KEY)
├── index.html              # Main HTML entry point
├── index.tsx               # Main Lit component (gdm-live-audio)
├── package.json            # Project configuration and dependencies
├── tsconfig.json           # TypeScript configuration
├── vite.config.ts          # Vite configuration
├── visual-3d.ts            # Three.js 3D visualization component
├── utils.ts                # Audio processing utilities
└── README.md               # This file
```

## 🧩 Component Architecture

The application is centered around the `gdm-live-audio` web component, which encapsulates all the logic for audio handling, session management, and visualization.

### 1. `gdm-live-audio` (`index.tsx`)

This is the main Lit component. Its responsibilities include:
- **State Management**: Uses Lit's `@state` decorator for reactive properties like `isRecording`, `status`, and `error`.
- **Audio Contexts**: Manages two `AudioContext` instances: one for 16kHz input (for Gemini) and one for 24kHz output (for playback).
- **Gemini Session**: Initializes and manages the `live` session with the Google Gemini API, including handling `onopen`, `onmessage`, `onerror`, and `onclose` callbacks.
- **Audio Processing**: Uses a `ScriptProcessorNode` to capture raw PCM audio data and send it to the Gemini API in real-time.
- **Rendering**: Renders the control buttons (start, stop, reset) and the `gdm-live-audio-visuals-3d` component.

### 2. `gdm-live-audio-visuals-3d` (`visual-3d.ts`)

This component handles the 3D visualization.
- **Three.js**: Uses `three.js` to create the scene, camera, and the audio-reactive sphere.
- **Shaders**: Implements custom GLSL shaders for the sphere and backdrop effects.
- **Audio Analysis**: Uses the Web Audio API's `AnalyserNode` to get real-time frequency and time-domain data from both the input and output audio streams to drive the visuals.

## 🔧 Installation and Setup

### 1. Prerequisites
- Node.js version 20.0.0 or higher
- npm, yarn, or pnpm

### 2. Installation

Clone the repository and install the dependencies:
```bash
npm install
```

### 3. Environment Variables

Create a `.env.local` file in the root of the project and add your Google Gemini API key:

```env
GEMINI_API_KEY=your_api_key_here
```

### 4. Usage

To run the development server:

```bash
npm run dev
```

This will start the Vite development server, and you can view the application at `http://localhost:3000` (or another port if 3000 is in use).

### 5. Building for Production

To create a production build:

```bash
npm run build
```

This will create a `dist` directory with the optimized and bundled assets. You can preview the production build locally with:

```bash
npm run preview
```

## 🧪 Testing

This project uses Jest for unit testing and Cypress for end-to-end (E2E) testing.

### 1. Unit Tests

Unit tests are located in the `__tests__` directory and are run with Jest. The test environment is configured in `jest.config.js` and `setupTests.ts` to mock browser APIs like `AudioContext` and `WebSocket` in a Node.js environment.

To run the unit tests:
```bash
npm test
```

To run the unit tests in watch mode:
```bash
npm run test:watch
```

### 2. End-to-End Tests

E2E tests are handled by Cypress. The configuration is located in the `cypress/` directory.

To open the Cypress test runner:
```bash
npm run cypress:open
```

This will open the Cypress dashboard, where you can run the E2E tests in a real browser environment.

## 🔑 Key Dependencies

- **Vite**: The build tool and development server.
- **Lit**: A simple library for building fast, lightweight web components.
- **TypeScript**: For type safety and a better development experience.
- **Three.js**: For the 3D audio visualization.
- **@google/genai**: The official Google Gemini API client.
- **Jest**: For unit testing.
- **Cypress**: For end-to-end testing.

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for details.
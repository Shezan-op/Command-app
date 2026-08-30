import '@testing-library/jest-dom';
import 'fake-indexeddb/auto';

// Mock Web Audio API
class MockAudioContext {
  currentTime = 0;
  state = 'running';
  createOscillator() {
    return {
      type: 'sine',
      frequency: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
      },
      connect: () => {},
      start: () => {},
      stop: () => {},
    };
  }
  createGain() {
    return {
      gain: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
      },
      connect: () => {},
    };
  }
  resume() {
    return Promise.resolve();
  }
}

// @ts-expect-error Mocking AudioContext
window.AudioContext = MockAudioContext;
// @ts-expect-error Mocking webkitAudioContext
window.webkitAudioContext = MockAudioContext;

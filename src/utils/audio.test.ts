import { describe, it, expect, vi } from 'vitest';
import SoundService from './audio';

describe('SoundService', () => {
  it('plays tick and finish alert without throwing when AudioContext is mocked', () => {
    const mockOsc = {
      type: 'sine',
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn()
    };
    const mockGain = {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn()
      },
      connect: vi.fn()
    };

    class MockAudioContext {
      state = 'suspended';
      currentTime = 0;
      destination = {};
      resume = vi.fn();
      createOscillator = vi.fn(() => mockOsc);
      createGain = vi.fn(() => mockGain);
    }

    vi.stubGlobal('AudioContext', MockAudioContext);
    vi.stubGlobal('navigator', { ...navigator, vibrate: vi.fn() });

    expect(() => SoundService.playTick()).not.toThrow();
    expect(() => SoundService.playFinishAlert()).not.toThrow();
    expect(mockOsc.start).toHaveBeenCalled();
  });
});

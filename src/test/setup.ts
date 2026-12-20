import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { beforeEach, vi } from 'vitest';
import { agonHistory } from '../utils/historyStack';

vi.mock('canvas-confetti', () => ({
  default: vi.fn()
}));

// Mock matchMedia para testes de componentes PWA / responsivos no jsdom
if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }))
  });
}

beforeEach(() => {
  localStorage.clear();
  agonHistory.resetForTests();
  if (typeof navigator !== 'undefined') {
    Object.defineProperty(navigator, 'language', {
      value: 'pt-BR',
      configurable: true
    });
  }
  vi.restoreAllMocks();
});

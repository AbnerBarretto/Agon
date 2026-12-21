import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    css: true,
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: [
        'src/services/**/*.ts',
        'src/infra/**/*.ts',
        'src/hooks/**/*.ts',
        'src/utils/**/*.ts',
        'src/components/**/*.{ts,tsx}',
        'src/tabs/**/*.{ts,tsx}'
      ],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
      thresholds: {
        lines: 90,
        statements: 87,
        functions: 85,
        'src/services/*Engine.ts': {
          lines: 95,
          functions: 95
        }
      }
    }
  }
});

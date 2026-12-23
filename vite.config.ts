import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { environment: 'happy-dom', setupFiles: 'tests/setup.ts', testTimeout: 60_000 }
});

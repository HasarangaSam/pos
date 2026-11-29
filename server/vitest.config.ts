import { defineConfig } from 'vitest/config';

// Windows note: run from a cwd with an uppercase drive letter (`C:\...`).
// A lowercase `c:\` cwd makes Vitest load twice ("failed to find the runner").
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    env: { NODE_ENV: 'test' },
    // First run downloads the mongod binary.
    hookTimeout: 120_000,
    testTimeout: 20_000,
    // Each file gets its own in-memory replica set; run files sequentially to keep memory low.
    fileParallelism: false,
  },
});

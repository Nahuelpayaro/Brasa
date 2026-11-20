import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      'server-only': path.resolve(__dirname, 'tests/stubs/server-only.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts', 'tests/**/*.test.ts'],
    // lib/prisma.ts requires a URL at import time; tests use in-memory fakes and never connect.
    env: {
      DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/never-connects',
    },
  },
})

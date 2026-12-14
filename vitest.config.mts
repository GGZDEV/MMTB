import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/int/**/*.int.spec.ts'],
    // Base de test séparée : les tests ne touchent jamais la base de démo ni ses photos.
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL || 'file:./data/test/payload.db',
      GALERIES_DIR: process.env.TEST_GALERIES_DIR || './data/test/galeries',
    },
    fileParallelism: false,
    hookTimeout: 60_000,
    testTimeout: 60_000,
  },
})

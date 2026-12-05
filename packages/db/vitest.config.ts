import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['./tests/setup/i18n-catalogs.ts'],
    globals: false,
    environment: 'node',
    testTimeout: 30000,
    hookTimeout: 30000,
  },
})

import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const here = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  // Next compiles JSX with the automatic runtime; vitest's default is the
  // classic one, which leaves components that never import React throwing
  // "React is not defined" the moment a test renders them. The settings page
  // render test is the first test that pulls in a whole page, so the runtime
  // has to match the one the app is built with.
  esbuild: { jsx: 'automatic' },
  resolve: {
    // mirror apps/web/tsconfig.json paths so route modules resolve in vitest.
    // Regex aliases first: any @learning-hub/core/<domain> subpath works
    // without listing it here (same rules as vitest.e2e.config.mjs).
    alias: [
      {
        find: /^@learning-hub\/core\/(.*)$/,
        replacement: resolve(here, '../../packages/core/src/$1'),
      },
      {
        find: '@learning-hub/core',
        replacement: resolve(here, '../../packages/core/src/index.ts'),
      },
      { find: /^@learning-hub\/db\/(.*)$/, replacement: resolve(here, '../../packages/db/src/$1') },
      { find: '@learning-hub/db', replacement: resolve(here, '../../packages/db/src/index.ts') },
      { find: /^@\/(.*)$/, replacement: resolve(here, 'src/$1') },
    ],
  },
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['./tests/setup/i18n-catalogs.ts'],
    globals: true,
    environment: 'node',
    testTimeout: 120000,
    hookTimeout: 180000,
  },
})

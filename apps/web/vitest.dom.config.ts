import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/**
 * The DOM project. Page-state tests need a document, and the default config
 * (`vitest.config.ts`) stays on `environment: 'node'` so every existing test keeps
 * running exactly as it did. Run this one with `npm run test:dom` from apps/web, or
 * `vitest run --config apps/web/vitest.dom.config.ts` from the repo root.
 *
 * Aliases mirror vitest.config.ts so route modules and `@/` imports resolve the same way.
 */
const here = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  // Same JSX runtime as the node project: components written for the app's automatic runtime
  // (no `import React`) otherwise fail here with "React is not defined" while the app builds fine.
  esbuild: { jsx: 'automatic' },
  resolve: {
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
    include: ['tests/dom/**/*.test.tsx'],
    globals: true,
    environment: 'happy-dom',
    testTimeout: 120000,
  },
})

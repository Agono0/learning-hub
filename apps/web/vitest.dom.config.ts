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
  // Next compiles JSX with the automatic runtime; vitest's default is the classic one, which throws
  // "React is not defined" for a component that never imports React. vitest.config.ts sets the same.
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: [
      {
        // Some app files import the core package by its source path (`@learning-hub/core/src/x`),
        // which Node resolves through the package's exports map and this alias chain would otherwise
        // send to `src/src/x`. Next does the same thing, so the test config has to agree with it.
        find: /^@learning-hub\/core\/src\/(.*)$/,
        replacement: resolve(here, '../../packages/core/src/$1'),
      },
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
    setupFiles: ['./tests/setup/i18n-catalogs.ts'],
    include: ['tests/**/*.test.tsx'],
    globals: true,
    environment: 'happy-dom',
    testTimeout: 120000,
  },
})

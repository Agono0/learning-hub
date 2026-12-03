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
  // Next compiles JSX with the automatic runtime; vitest's default is the
  // classic one, which leaves any component that never imports React throwing
  // "React is not defined" the moment a test renders it. `vitest.config.ts`
  // already matches the app this way, so the DOM project matches it too.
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

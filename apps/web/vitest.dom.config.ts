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
  // The app's tsconfig keeps `jsx: preserve` because Next compiles the JSX itself, so a component
  // written for the Next build has no `React` binding in the file. Without this, every dom test that
  // mounts such a component dies with "React is not defined" before it reaches its assertion, which
  // reads as a broken test rather than a broken harness. This is the same setting vitest.config.ts
  // already carries, so the DOM project transforms JSX the way the app is built.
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

import { defineConfig } from 'vitest/config'
import { alias, esbuild } from './vitest.shared'

/**
 * The DOM project, run alone. Page-state tests need a document, and the default config
 * (`vitest.config.ts`) keeps its node project on `environment: 'node'` so every existing test keeps
 * running exactly as it did. Run this one with `npm run test:dom` from apps/web, or
 * `vitest run --config apps/web/vitest.dom.config.ts` from the repo root.
 *
 * The JSX runtime and the aliases come from vitest.shared.ts, the same module vitest.config.ts
 * reads, so the two cannot disagree about how a page's imports resolve.
 */
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: { alias },
  test: {
    setupFiles: ['./tests/setup/db-path.ts', './tests/setup/webaudio.ts', './tests/setup/i18n-catalogs.ts'],
    include: ['tests/**/*.test.tsx'],
    globals: true,
    environment: 'happy-dom',
    testTimeout: 120000,
  },
})

import { defineConfig } from 'vitest/config'
import { alias, esbuild } from './vitest.shared'

export default defineConfig({
  // The JSX runtime and the module aliases both configs share live in vitest.shared.ts.
  esbuild,
  resolve: { alias },
  test: {
    setupFiles: ['./tests/setup/i18n-catalogs.ts'],
    // A lane filtering to a node test path leaves the DOM project with nothing to run, and an empty
    // run is not a failure. It is a run-level flag, so it sits here rather than on a project.
    passWithNoTests: true,
    // Two projects, one runner. The node suite keeps its glob and environment; the DOM suite runs
    // in happy-dom with the same aliases and JSX runtime. Before this the .tsx files were collected
    // only by vitest.dom.config.ts, which nothing in `check` and nothing in CI ever called, so 115
    // tests existed and no gate ran them.
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          include: ['tests/**/*.test.ts'],
          globals: true,
          environment: 'node',
          testTimeout: 120000,
          hookTimeout: 180000,
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          include: ['tests/dom/**/*.test.tsx'],
          globals: true,
          environment: 'happy-dom',
          testTimeout: 120000,
        },
      },
    ],
  },
})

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
    // (and @learning-hub/core/src/<domain>, which packages/core/package.json exports as `./src/*`
    // and six app pages import; without the optional `src/` it resolved to src/src/<domain>)
    // without listing it here (same rules as vitest.e2e.config.mjs).
    alias: [
      {
        find: /^@learning-hub\/core\/(?:src\/)?(.*)$/,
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
          include: ['tests/**/*.test.tsx'],
          globals: true,
          environment: 'happy-dom',
          testTimeout: 120000,
        },
      },
    ],
  },
})

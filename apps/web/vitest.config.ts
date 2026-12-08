import { defineConfig } from 'vitest/config'
import { alias, esbuild } from './vitest.shared'

export default defineConfig({
  // The JSX runtime and the module aliases both configs share live in vitest.shared.ts.
  esbuild,
  resolve: { alias },
  test: {
    setupFiles: ['./tests/setup/db-path.ts', './tests/setup/i18n-catalogs.ts'],
    // No passWithNoTests here. An empty run is a failure: a gate that runs one file by path, such as
    // check:honest-refusal, must fail when that path stops matching. A call site that legitimately
    // filters to nothing carries --passWithNoTests itself (ci.yml, the `test:dom --changed` step).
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
          // A test that reaches a route opens a database: the registration the server's boot path
          // performs, then a migrated temp database, removed afterwards (tests/setup/temp-db.ts).
          // Declared on this project rather than at the root so the `boot` project below can run
          // with nothing registered.
          setupFiles: ['./tests/setup/temp-db.ts', './tests/setup/i18n-catalogs.ts'],
          // The one suite that proves what happens with nothing registered: it must not inherit the
          // harness registration, so it runs in its own project below with no setup files.
          exclude: ['tests/db-boot-migrations.test.ts'],
          globals: true,
          environment: 'node',
          testTimeout: 120000,
          hookTimeout: 180000,
        },
      },
      {
        extends: true,
        test: {
          name: 'boot',
          include: ['tests/db-boot-migrations.test.ts'],
          // Nothing inherited: this project exists to run with no registration and no database.
          setupFiles: [],
          globals: true,
          environment: 'node',
          testTimeout: 120000,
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
          // The DOM job runs `vitest.dom.config.ts`, which installs the Web Audio mock. Without it
          // here, `--project dom` reported a file red that `bun run test:dom` passes: an audio graph
          // whose nodes do not exist throws a rejection nothing handles. Two configs for one suite
          // have to agree about setup as well as about aliases.
          setupFiles: ['./tests/setup/db-path.ts', './tests/setup/webaudio.ts', './tests/setup/i18n-catalogs.ts'],
        },
      },
    ],
  },
})

/**
 * dependency-cruiser rules for learning-hub: layering, orphans and reachability.
 * Run with `npm run check:deps`. Complements `knip --production` (unused code); this file owns
 * the layering rules and "nothing reaches it from an entry point".
 */
const TESTS = '(^|/)(tests?|__tests__|e2e)/|\\.(test|spec)\\.[cm]?[jt]sx?$'

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'core-not-to-apps',
      comment: 'packages/core is runtime-neutral and must not import any app.',
      severity: 'error',
      from: { path: '^packages/core/' },
      to: { path: '^apps/' },
    },
    {
      name: 'packages-not-to-apps',
      comment: 'Packages must not import apps.',
      severity: 'error',
      from: { path: '^packages/' },
      to: { path: '^apps/' },
    },
    {
      name: 'core-not-to-db',
      comment: 'core sits below db.',
      severity: 'error',
      from: {
        path: '^packages/core/',
        // Ratchet: the one known exception is allowlisted by name, any new one fails.
        // The injection refactor is done: ai/settings.ts takes its store by registration and imports
        // nothing from db. node/ai-settings.ts is the Node-only adapter that is handed to it, and it
        // loads the db package lazily; that is the adapter's whole job, so it is the one file that may.
        pathNot: '^packages/core/src/node/ai-settings\\.ts$',
      },
      to: { path: '^packages/db/' },
    },
    {
      name: 'apps-not-to-db',
      comment:
        'Apps reach storage through core or a server handler, not the db package directly. ' +
        'Existing violations are counted in the report; new ones fail once the baseline is set.',
      severity: 'warn',
      from: { path: '^apps/', pathNot: ['^apps/(server|web/src/server)/', TESTS] },
      to: { path: '^packages/db/' },
    },
    {
      name: 'prod-not-to-tests',
      comment: 'Production code must not import test files.',
      severity: 'error',
      from: { pathNot: TESTS },
      // A route file is a URL, not a test: /api/webhooks/inbound/:id/test is a production endpoint whose
      // path segment happens to be named "test", and a route's name cannot change. Nothing else is exempt.
      to: { path: TESTS, pathNot: '^apps/web/src/server/handlers/.*/route\\.ts$' },
    },
    {
      name: 'no-orphans',
      comment:
        'A module with no imports and no importers. Reachability from entry points is owned by ' +
        '`knip --production` (a dependency-cruiser reachable rule does not finish on this repo).',
      severity: 'warn',
      from: {
        orphan: true,
        path: '^(apps|packages)/[^/]+/src/',
        pathNot: [TESTS, '\\.d\\.ts$', '\\.(json|css)$'],
      },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['(^|/)(\\.next|\\.next-tauri|dist|out|node_modules|src-tauri)/'] },
    tsConfig: { fileName: 'apps/web/tsconfig.json' },
    tsPreCompilationDeps: false,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'default', 'types'],
    },
    moduleSystems: ['es6', 'cjs'],
    skipAnalysisNotInRules: true,
  },
}

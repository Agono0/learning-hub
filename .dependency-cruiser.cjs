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
        // Ratchet: the one known violation is allowlisted by name, any new one fails.
        // TODO(injection refactor): packages/core/src/ai/settings.ts should receive its store
        // by injection instead of importing the db package; delete this entry when it does.
        pathNot: '^packages/core/src/ai/settings\\.ts$',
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
      to: { path: TESTS },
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

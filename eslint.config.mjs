// @ts-check
// ESLint flat config. Deliberately minimal: typescript-eslint recommended with
// `no-explicit-any` as a warning — style is Prettier's job (see .prettierrc).
import tseslint from 'typescript-eslint'

const NODE_ONLY_MESSAGE =
  'Node-only module — not available in the native webview (see docs/native.md).'

export default tseslint.config(
  {
    // Generated / vendored / private directories — never lint these.
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      '**/.next/**',
      '**/.next-tauri/**',
      'apps/web/public/vendor/**',
      // Deliberately broken fixtures: scripts/project-partition-tsc.test.mjs needs a file that does
      // not parse and a file with a type error, so linting them reports the fixture, not a defect.
      'scripts/fixtures/**',
      // The render harness bundles its entry files with esbuild (build-tax.sh and the
      // commands in render-preview/RUN.md, all writing <name>-bundle.js next to the
      // entry). A bundle is output, not source: it is regenerated from the entry, and
      // linting one reports the shapes the bundler emits (1,850 errors in
      // tax-bundle.js) and exhausts the heap before eslint can print them. Two
      // patterns, both naming the build's convention, so nothing a person wrote in
      // that directory can match: `bundle.js` (RUN.md's browser-entry output) and
      // `<name>-bundle.js` (every other entry).
      'apps/web/render-preview/bundle.js',
      'apps/web/render-preview/**/*-bundle.js',
      'apps/native/src-tauri/target/**',
      'apps/native/src-tauri/gen/**',
      'data/**',
      '.agents/**',
      '.zcode/**',
      'math-333/**',
      '.husky/_/**',
      'package-lock.json',
    ],
  },
  {
    // A directive that suppresses nothing is protection that was never there, and it reads as a
    // considered decision to the next person. ESLint only checks directives when this is on: it
    // does not compare a disable comment against the config otherwise. The one that reached main
    // named a rule the config does not define (`react-hooks/exhaustive-deps` in
    // apps/web/src/lib/use-global-timer.tsx), so it suppressed nothing and the lint step found out
    // by erroring on it rather than by reporting it as unused.
    //
    // ESLint tracks these by default at "warn"; this sets "error" so a stale directive fails the
    // lint step instead of joining a warning list nobody reads, which is the same silent
    // protection one level quieter. Safe to be an error now: a full-repo `eslint .` with the option
    // on reports zero unused directives across the 32 files that carry one.
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },
  // TypeScript files: typescript-eslint recommended (syntax-level rules only —
  // no type-aware linting, which keeps lint fast and independent of the compiler).
  ...tseslint.configs.recommended,
  // Plain JS build/tooling scripts get the same parser.
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.base],
    rules: {
      // CommonJS has no `import`, so a .cjs file has to call require(). The typescript-eslint rule
      // is written for TS modules and flagged every require() in render-preview/sweep/sweep.cjs, so
      // it is off for these file types only, not repo-wide.
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    rules: {
      // A repeated key in one object literal is TS1117, and the last value silently wins at
      // runtime. Only the compiler catches it and the repo does not typecheck the whole tree, so
      // a merge that keeps both sides of a conflict can ship one: that is how
      // POST /api/implementation-intentions answered 500 for every request (#1549).
      'no-dupe-keys': 'error',
      // Error-class rules from eslint:recommended that this config never turned on. The audit that
      // produced this list: 45 of 55 error-class rules were missing, and the duplicate object key
      // that cost a live 500 (#1549) was one of them. These 37 report a bug that cannot be intended
      // and cost nothing to hold, and they run on every lint. Do not read this list as rules that
      // have never fired: `no-duplicate-case` earned its place by catching a second
      // `case 'card_embed'` in PrintBlocks.tsx whose block the first label shadowed, so the printed
      // sheet never reached the fallback it was written for (#3289). A rule that says zero hits in
      // this file is a rule the next sweep skips.
      'no-duplicate-case': 'error',
      'no-unreachable-loop': 'error',
      'no-fallthrough': 'error',
      'no-cond-assign': 'error',
      'no-self-assign': 'error',
      'no-self-compare': 'error',
      'no-constant-condition': 'error',
      'no-constant-binary-expression': 'error',
      'no-sparse-arrays': 'error',
      'no-async-promise-executor': 'error',
      'no-compare-neg-zero': 'error',
      'no-empty-pattern': 'error',
      'no-global-assign': 'error',
      'no-loss-of-precision': 'error',
      'no-object-constructor': 'error',
      'no-prototype-builtins': 'error',
      'no-regex-spaces': 'error',
      'no-unused-labels': 'error',
      'no-unused-private-class-members': 'error',
      'no-useless-backreference': 'error',
      'require-yield': 'error',
      'no-ex-assign': 'error',
      'no-inner-declarations': 'error',
      'no-irregular-whitespace': 'error',
      'no-useless-catch': 'error',
      'no-useless-rename': 'error',
      'no-lone-blocks': 'error',
      'no-multi-str': 'error',
      'no-new-wrappers': 'error',
      'no-octal': 'error',
      'no-octal-escape': 'error',
      'no-proto': 'error',
      'no-shadow-restricted-names': 'error',
      'no-throw-literal': 'error',
      'no-undef-init': 'error',
      'no-useless-computed-key': 'error',
      'no-useless-constructor': 'error',
      // `any` is tolerated in existing code; flag it so new code avoids it.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        // `access` is the handler's declaration, read from the file by scripts/check-access-declarations.mjs
        // and by whoever opens the handler: it is a record, not a local the module forgot to use.
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_|^access$', caughtErrors: 'none' },
      ],
    },
  },
  // Code that also runs inside the native apps' webview worker must not
  // STATICALLY import Node-only modules: the Tauri build aliases them to stubs
  // (src/platform/shims), so they would compile and then fail on-device.
  // Use a dynamic import() behind a runtime check, or an injected port.
  {
    files: [
      'apps/web/src/server/handlers/**/*.ts',
      'apps/web/src/hub/**/*.ts',
      'apps/web/src/lib/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*'],
              message:
                'Runs in the native webview — use a dynamic import() behind a runtime check (see docs/native.md).',
            },
            {
              group: ['fs/*'],
              message:
                'Node-only module — not available in the native webview (see docs/native.md).',
            },
          ],
          // Exact module names, matched as names. As patterns they matched a path SEGMENT, so
          // `../server/handlers/pages/graph/path/route` was reported as the module `path` and the
          // handler registry was exempted for a year's worth of nothing (#2072).
          paths: [
            { name: 'fs', message: NODE_ONLY_MESSAGE },
            { name: 'path', message: NODE_ONLY_MESSAGE },
            { name: 'os', message: NODE_ONLY_MESSAGE },
            { name: 'child_process', message: NODE_ONLY_MESSAGE },
            { name: 'better-sqlite3', message: NODE_ONLY_MESSAGE },
          ],
        },
      ],
    },
  },
  // The disk half of the pre-restore safety copies. It is in the hub worker's graph (the backup
  // routes are in the registry). The node:fs / node:path imports are the server's store only; in the
  // webview the same module picks an OPFS-backed store when navigator.storage.getDirectory exists, and
  // never calls these. They stay static: a dynamic import would make the store's setup async for no
  // gain, and the webview shim only throws if a node call is made, which that branch never does.
  {
    files: ['apps/web/src/server/handlers/backup/safety-store.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  // The capacity console's free-space figure (`freeBytesOnDisk`, spec 22.19). `statfsSync` measures
  // the volume the database file sits on, which has no webview equivalent, so it cannot be replaced
  // by an injected port or a browser call. The route is in the hub worker's graph
  // (`diagnostics/capacity` is in handlers-registry.ts), and #2135 added the shim export that lets
  // the worker bundle at all: the shim refuses loudly only if it is EXECUTED, freeBytesOnDisk()
  // catches that and returns null, and the console renders null as "could not be measured". The
  // import stays static because making it a dynamic one would make spaceView() async for a figure
  // the console already treats as optional. Same shape of exemption as safety-store.ts above.
  {
    files: ['apps/web/src/server/handlers/diagnostics/capacity/space-view.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  // AGENTS.md rule 1: No raw fetch in UI code.
  // Raw fetch silently breaks native apps — use apiGet/apiSend/apiUpload/apiStream/apiDownload from @/lib/transport.
  {
    files: [
      'apps/web/app/**/*.{ts,tsx}',
      'apps/web/src/components/**/*.{ts,tsx}',
      'apps/web/src/ui/**/*.{ts,tsx}',
      'apps/web/src/platform/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='fetch']",
          message:
            'Raw fetch in UI code breaks native apps — use apiGet/apiSend/apiUpload/apiStream/apiDownload from @/lib/transport (AGENTS.md rule 1).',
        },
      ],
    },
  },
)

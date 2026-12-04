// @ts-check
// ESLint flat config. Deliberately minimal: typescript-eslint recommended with
// `no-explicit-any` as a warning — style is Prettier's job (see .prettierrc).
import tseslint from 'typescript-eslint'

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
      // and produce zero hits across apps and packages, so they cost nothing to hold.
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
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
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
              group: ['fs', 'fs/*', 'path', 'os', 'child_process', 'better-sqlite3'],
              message:
                'Node-only module — not available in the native webview (see docs/native.md).',
            },
          ],
        },
      ],
    },
  },
  // The handler registry is a server-side routing table: every handler it names touches the
  // database, and no client module reaches it (scripts/check-registry-server-only.mjs walks every
  // `use client` module and fails if one ever does). The Node-only rule above covers
  // `apps/web/src/hub/**` because hub code may run in the native webview; this file may not.
  {
    files: ['apps/web/src/hub/handlers-registry.ts'],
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

# Checks that run on a bare checkout

A bare checkout is this repo with node and git and nothing else: no `bun install`, no
`node_modules`, no build. Most of `scripts/` runs there anyway. Lanes keep saying "cannot run here,
no node_modules" about files that run in a quarter of a second, so this is the list that makes the
claim checkable before someone makes it again.

Before writing that sentence, run the file. If it needs a tool, name the tool.

Every number below was measured on 2026-12-08 in a clone of `main` at `51f4ac26`, with no
`node_modules` and no build, by running each command once on that checkout.

## Runnable is not green

184 of the 227 commands measured here run without an install, in 147.8s together, at a median of
174ms. 35 of those 184 reported a finding on this checkout, and a finding is not automatically
yours: I re-ran `check:direction`, `check:upsert-scope`, `check:numbers`, `check:text-scale` and
`scripts/check-aria-labels.test.mjs` (0 pass, 19 fail) on a clean worktree at `51f4ac26` and they
failed there too. Run the file and
read its verdict instead of assuming the failure or the pass belongs to your change.

## Start here

```bash
node scripts/run-checks.mjs --list                 # the 162 check:members steps, in order
node scripts/run-checks.mjs --only check:jsx-entities,check:dupe-keys
node scripts/run-checks.mjs --json /tmp/verdicts.json
```

The runner preflights bun, node, git, tsx, knip, depcruise and vitest, and prints what is
missing before a step starts. Its table has five states and only one of them means the machine
cannot: `NO-TOOL`. `COULD-NOT-RUN` is the check's own exit 2, which means nothing was checked.

### Exit 2 is "did not measure", exit 1 is "measured and this tree fails"

A check that could not perform its measurement exits 2, whatever stopped it: no token, no
install, no checkout, a registry it could not read, a discovery that looked in the wrong place,
an export that produced no pages, a rule that could not classify a value. A check that measured
and found a problem exits 1.

Findings outrank could-not-run. A gate that has both prints both and exits 1, so a real red is
never softened into "I could not look". The two codes are not a ranking of severity: they say
which of two different things happened, and a lane reads 2 as "nothing here is your diff" and 1
as "something in this tree is wrong".

For a single file, which is what a lane usually needs:

```bash
node --test scripts/check-duplicate-keys.test.mjs    # the cases, 174ms
node scripts/check-duplicate-keys.mjs                # the gate itself
```

## The 163 member steps of `check:members`

163 member steps, 102 runnable on a bare checkout: counted at `d8540a18b` from the wiring change in
`check:i18n-studio-strings`, not from a run. The per-step timings and the split below are still the
`51f4ac26` measurement, so one step is listed nowhere in them.

101 run here, 71.6s together. 24 cannot start because their npm command is `tsx ...`, and 4 need
vitest. The remaining 33 need an install, a token or the build output, and the list says which.

### The 101 that run here

```
  836ms  check:a11y-labels:test            node --test scripts/check-aria-labels.test.mjs
  567ms  check:access-declarations         node scripts/check-access-declarations.mjs
  552ms  check:api                         node scripts/check-api-flows.mjs
   1.3s  check:arabic:test                 node --test scripts/check-arabic-quality.test.mjs
   6.3s  check:arg-order                   node scripts/check-arg-order.mjs
  565ms  check:asset-paths                 node scripts/check-asset-paths.mjs
  519ms  check:asset-paths:test            node --test scripts/check-asset-paths.test.mjs
   44ms  check:backfill-verification       node scripts/check-backfill-verification.mjs
  208ms  check:baseline-quantity           node scripts/check-baseline-quantity.mjs
  624ms  check:branch-base:test            node --test scripts/check-branch-base.test.mjs
  117ms  check:client-graph                node scripts/check-client-graph.mjs
  247ms  check:client-graph:test           node --test scripts/check-client-graph.test.mjs
  797ms  check:component-mocks             node scripts/check-component-mocks.mjs
  169ms  check:component-mocks:test        node --test scripts/check-component-mocks.test.mjs
   2.6s  check:conflict-markers            node scripts/check-conflict-markers.mjs
   1.1s  check:copy-literals               node scripts/check-copy-literals.mjs
  165ms  check:copy-objects                node scripts/check-copy-objects.mjs
  281ms  check:copy-objects:test           node --test scripts/check-copy-objects.test.mjs
  875ms  check:core-barrel-imports         node scripts/check-core-barrel-imports.mjs
  234ms  check:cross-gate-pairs            node scripts/check-cross-gate-contradictions.mjs
  685ms  check:cross-gate-pairs:test       node --test scripts/check-cross-gate-contradictions.test.mjs
   1.0s  check:deps                        node scripts/depcruise-shared.mjs
  358ms  check:direction                   node scripts/check-logical-direction.mjs
  624ms  check:duplicate-exports           node scripts/check-duplicate-exports.mjs
  567ms  check:extensionless-imports       node scripts/check-extensionless-imports.mjs
  791ms  check:extensionless-imports:test  node --test scripts/check-extensionless-imports.test.mjs
   75ms  check:gate-map                    node scripts/gate-map.mjs
  143ms  check:gate-map:test               node --test scripts/gate-map.test.mjs
  827ms  check:glossary:test               node --test scripts/check-glossary-vocabulary.test.mjs
  241ms  check:handler-reachability        node scripts/check-handler-reachability.mjs
  184ms  check:hardcoded-plurals           node scripts/check-hardcoded-plurals.mjs
  104ms  check:hardcoded-plurals:test      node --test scripts/check-hardcoded-plurals.test.mjs
   29ms  check:hooks                       node scripts/check-hooks.mjs
  145ms  check:hooks:test                  node --test scripts/check-hooks.test.mjs
  186ms  check:hub-registry                node scripts/check-hub-registry.mjs
  185ms  check:i18n-coverage:test          node --test scripts/check-i18n-coverage.test.mjs
   1.4s  check:i18n-dynamic-keys           node scripts/check-i18n-dynamic-keys.mjs
   1.5s  check:i18n-dynamic-keys:test      node --test scripts/check-i18n-dynamic-keys.test.mjs
   5.6s  check:i18n-keys                   node scripts/check-i18n-keys.mjs
  116ms  check:i18n-keys-used:test         node --test scripts/check-i18n-keys-used.test.mjs
  230ms  check:i18n-namespaces             node scripts/check-i18n-namespaces.mjs --strict
   1.4s  check:key-routes                  node scripts/check-key-route-ratchet.mjs
  517ms  check:key-routes:test             node --test scripts/check-key-route-ratchet.test.mjs
   2.0s  check:land-ready:test             node --test scripts/check-land-ready.test.mjs
  369ms  check:lane-registrations          node scripts/check-lane-registrations.mjs
  265ms  check:lane-registrations:test     node --test scripts/check-lane-registrations.test.mjs
  250ms  check:load-failure                node scripts/check-load-failure-adoption.mjs
  228ms  check:merge-reverts               node scripts/check-merge-reverts.mjs
  777ms  check:merge-reverts:test          node --test scripts/check-merge-reverts.test.mjs
  255ms  check:motion                      node scripts/check-motion-adoption.mjs --strict
   80ms  check:motion-map                  node scripts/motion-map.mjs --check
   1.7s  check:motion-numbers              node scripts/check-motion-numbers.mjs
  503ms  check:numbers                     node scripts/check-number-formatting.mjs
   99ms  check:percent-signs               node scripts/check-percent-signs.mjs
   8.6s  check:perf                        node scripts/check-perf-budget.mjs --strict
   50ms  check:platform-mobile             node scripts/check-platform-mobile.mjs
  114ms  check:plural-args:test            node --test scripts/check-plural-args.test.mjs
   81ms  check:plural-calls:test           node --test scripts/check-plural-calls.test.mjs
  113ms  check:plural-coverage:test        node --test scripts/check-plural-coverage.test.mjs
  175ms  check:plural:test                 node --test scripts/check-plural-forms.test.mjs
   45ms  check:preview-entries             node scripts/check-preview-entries.mjs
  105ms  check:preview-entries:test        node --test scripts/check-preview-entries.test.mjs
  155ms  check:raw-local-storage           node scripts/check-raw-local-storage.mjs
  134ms  check:render-manifest             node scripts/check-render-manifest.mjs
  164ms  check:route-wiring                node scripts/check-route-wiring.mjs
  498ms  check:row-scope                   node scripts/check-row-scope.mjs
  130ms  check:row-scope:test              node --test scripts/check-row-scope.test.mjs
   74ms  check:server-barrel-imports       node scripts/check-server-barrel-imports.mjs
  121ms  check:source-literals             node scripts/check-source-literals.mjs
   58ms  check:stray-python                node scripts/check-stray-python.mjs
  152ms  check:suite-wiring                node scripts/check-suite-wiring.mjs
  116ms  check:suite-wiring:test           node --test scripts/check-suite-wiring.test.mjs
   52ms  check:supply-chain                node scripts/check-supply-chain.mjs
   2.4s  check:surface-subsets             node scripts/check-surface-subsets-against-base.mjs
  235ms  check:sweep-baseline              node --test scripts/sweep-baseline.test.mjs
  253ms  check:tests                       node scripts/check-test-hygiene.mjs
  386ms  check:text-scale                  node scripts/check-text-scale.mjs
   31ms  check:text-scale:test             node scripts/check-text-scale.mjs --self-test
  476ms  check:touch-targets               node scripts/check-touch-targets.mjs
   1.1s  check:touch-targets:test          node --test scripts/check-touch-targets.test.mjs
  174ms  check:transactions-immediate      node scripts/check-transactions-immediate.mjs
   85ms  check:translators:test            node --test scripts/check-translator-construction.test.mjs
   60ms  check:ui-strings                  node scripts/check-ui-hardcoded-strings.mjs
  131ms  check:unrun-tests                 node scripts/check-unrun-tests.mjs
  210ms  check:upsert-scope                node scripts/check-upsert-scope.mjs
  179ms  check:upsert-scope:test           node --test scripts/check-upsert-scope.test.mjs
   39ms  check:vendored                    node scripts/gen-vendored-index.mjs --check
  595ms  check:vendored:test               node --test scripts/gen-vendored-index.test.mjs
  460ms  check:web-barrel-imports          node scripts/check-web-barrel-imports.mjs
   39ms  check:workflow-routing            node scripts/check-workflow-routing.mjs
   60ms  check:workflow-shape              node scripts/check-workflow-shape.mjs
  181ms  ci:changes:test                   node --test scripts/ci-changes.test.mjs
  121ms  test:api-flows                    node --test scripts/check-api-flows.test.mjs
  103ms  test:conflict-markers             node --test scripts/check-conflict-markers.test.mjs
   82ms  test:hardcoded-white              node --test scripts/check-hardcoded-white.test.mjs
  112ms  test:hub-registry                 node --test scripts/check-hub-registry.test.mjs
   80ms  test:ink-on-fill                  node --test scripts/check-ink-on-fill.test.mjs
  516ms  test:perf-budget                  node --test scripts/check-perf-budget.test.mjs
  113ms  test:shot-manifest                node --test scripts/check-shot-manifest.test.mjs
   9.1s  test:surface-subsets              node --test scripts/check-surface-subsets-against-base.test.mjs
   1.8s  verify:changed:test               node --test scripts/verify-changed.test.mjs
```

### The 22 that need `tsx`

Their npm command starts with `tsx`, so they need `node_modules` even when the script they run
would not.

```
check:arabic               tsx scripts/check-arabic-quality.mjs
check:assets               tsx scripts/check-assets.ts
check:assets-fresh         tsx scripts/check-assets.ts --check
check:callers              tsx scripts/module-callers.mjs --ratchet --strict
check:glossary             tsx scripts/check-glossary-vocabulary.mjs
check:i18n-coverage        tsx scripts/i18n-coverage.mjs
check:i18n-duplicate-keys  tsx scripts/check-i18n-duplicate-keys.mjs
check:i18n-key-families    tsx scripts/check-i18n-key-families.mjs
check:i18n-keys-used       tsx scripts/check-i18n-keys-used.mjs
check:i18n-parity          tsx scripts/check-i18n-parity.mjs
check:mounts               tsx scripts/check-mount-count.mjs --strict
check:plural               tsx scripts/check-plural-forms.mjs
check:plural-args          tsx scripts/check-plural-args.mjs
check:plural-calls         tsx scripts/check-plural-calls.mjs
check:plural-coverage      tsx scripts/check-plural-coverage.mjs --strict
check:route-baseline       tsx scripts/generate-undeclared-routes.ts --check
check:route-handlers       tsx --tsconfig apps/web/tsconfig.json scripts/check-route-handlers.ts
check:schema-ddl           tsx scripts/gen-schema-ddl-snapshot.ts --check
check:schema-drift         tsx scripts/check-schema-drift.ts
check:surface-catalogs     tsx scripts/gen-surface-catalogs.mjs --check
check:surface-lanes        tsx scripts/check-surface-lanes.mjs
check:surface-manifests    tsx scripts/gen-surface-manifests.mjs --check
```

### The 4 that need vitest

```
check:anonymous-refusal  (node scripts/web-vitest.mjs tests/every-route-refuses-anonymous.test.ts)
check:arabic-plural-guards  (node scripts/web-vitest.mjs tests/arabic-plural-guards.test.ts)
check:honest-refusal  (node scripts/web-vitest.mjs tests/every-route-honest-refusal.test.ts)
check:surface-lane-manifests  (node scripts/web-vitest.mjs tests/surface-lane-manifests.test.ts)
```

### The 33 that cannot run here

```
step                            needs                              command
check:gen-app-icons:test        @resvg/resvg-js                    node --test scripts/gen-app-icons.test.mjs
check:close-proof               a GitHub token                     node scripts/check-close-proof.mjs
check:migration-collisions      a GitHub token                     node scripts/check-migration-collisions.mjs
check:parses                    esbuild                            node scripts/check-esbuild-parses.mjs
check:plan-shape                esbuild                            node --test ...
check:route-bytes               esbuild                            node scripts/check-route-bytes.mjs --strict
check:shim-exports              esbuild                            node scripts/check-shim-exports.mjs
check:tooling                   esbuild                            node --test ...
check:zod-doors                 esbuild                            node scripts/check-zod-doors.mjs
test:route-bytes                esbuild                            node --test scripts/check-route-bytes.test.mjs
check:unused                    knip                               node scripts/check-unused-ratchet.mjs
check:bundle-budget             the export build's .next manifest  node scripts/check-bundle-budget.mjs
check:i18n-key-families:test    tsx                                node --test scripts/check-i18n-key-families.test.mjs
check:i18n-keys:test            tsx                                node --test scripts/check-i18n-keys.test.mjs
check:a11y-labels               typescript                         node scripts/check-aria-labels.mjs
check:barrel-imports            typescript                         node scripts/check-barrel-imports.mjs
check:dupbind                   typescript                         node scripts/check-duplicate-bindings.mjs
check:dupe-keys                 typescript                         node scripts/check-duplicate-keys.mjs
check:export-ambiguity          typescript                         node scripts/check-export-ambiguity.mjs
check:hardcoded-white           typescript                         node scripts/check-hardcoded-white.mjs
check:i18n-duplicate-keys:test  typescript                         node --test scripts/check-i18n-duplicate-keys.test.mjs
check:i18n-key-domain:test      typescript                         node --test scripts/check-i18n-key-domain.test.mjs
check:ink-on-fill               typescript                         node scripts/check-ink-on-fill.mjs
check:jsx-entities              typescript                         node scripts/check-jsx-entities.mjs
check:jsx-scope                 typescript                         node scripts/check-jsx-scope.mjs
check:prop-names                typescript                         node scripts/check-prop-names.mjs
check:scope-order               typescript                         node scripts/check-scope-order.mjs
check:scripts                   typescript                         node scripts/check-package-scripts.mjs
check:spec-map                  typescript                         node scripts/spec-map.mjs
check:translators               typescript                         node scripts/check-translator-construction.mjs
check:wiring                    typescript                         node scripts/check-wiring.mjs
typecheck:changed               typescript                         node scripts/typecheck-closure.mjs --changed --group
check:uncollected-tests         vitest/config                      node scripts/check-uncollected-tests.mjs
```

## The other `node --test` files

`scripts/` holds 137 `*.test.mjs` files, and 121 of them run here. They are
what a lane should reach for first: a file that imports only node builtins and reads the tree has
no reason to wait for an install.

```
  222ms  scripts/check-access-declarations.test.mjs
  121ms  scripts/check-api-flows.test.mjs
   1.3s  scripts/check-arabic-quality.test.mjs
  530ms  scripts/check-arg-order.test.mjs
  836ms  scripts/check-aria-labels.test.mjs
  519ms  scripts/check-asset-paths.test.mjs
  122ms  scripts/check-backfill-verification.test.mjs
   92ms  scripts/check-barrel-imports.test.mjs
   1.1s  scripts/check-baseline-quantity.test.mjs
  624ms  scripts/check-branch-base.test.mjs
  256ms  scripts/check-bundle-budget.test.mjs
  247ms  scripts/check-client-graph.test.mjs
  962ms  scripts/check-close-proof.test.mjs
   2.4s  scripts/check-commit-identity.test.mjs
  169ms  scripts/check-component-mocks.test.mjs
  103ms  scripts/check-conflict-markers.test.mjs
  14.2s  scripts/check-copy-literals.test.mjs
  281ms  scripts/check-copy-objects.test.mjs
  115ms  scripts/check-core-barrel-imports.test.mjs
  685ms  scripts/check-cross-gate-contradictions.test.mjs
   84ms  scripts/check-duplicate-bindings.test.mjs
  114ms  scripts/check-duplicate-exports.test.mjs
  169ms  scripts/check-duplicate-keys.test.mjs
   90ms  scripts/check-export-ambiguity.test.mjs
  791ms  scripts/check-extensionless-imports.test.mjs
  827ms  scripts/check-glossary-vocabulary.test.mjs
  107ms  scripts/check-handler-reachability.test.mjs
  104ms  scripts/check-hardcoded-plurals.test.mjs
   82ms  scripts/check-hardcoded-white.test.mjs
  145ms  scripts/check-hooks.test.mjs
  112ms  scripts/check-hub-registry.test.mjs
  185ms  scripts/check-i18n-coverage.test.mjs
   1.5s  scripts/check-i18n-dynamic-keys.test.mjs
  116ms  scripts/check-i18n-keys-used.test.mjs
  224ms  scripts/check-i18n-namespaces.test.mjs
   80ms  scripts/check-ink-on-fill.test.mjs
   83ms  scripts/check-jsx-scope.test.mjs
  517ms  scripts/check-key-route-ratchet.test.mjs
   2.0s  scripts/check-land-ready.test.mjs
  265ms  scripts/check-lane-registrations.test.mjs
  116ms  scripts/check-list-scope.test.mjs
  126ms  scripts/check-load-failure-adoption.test.mjs
  623ms  scripts/check-logical-direction.test.mjs
  777ms  scripts/check-merge-reverts.test.mjs
   1.8s  scripts/check-motion-numbers.test.mjs
  122ms  scripts/check-mutating-route-capability.test.mjs
  125ms  scripts/check-number-formatting.test.mjs
  102ms  scripts/check-percent-signs.test.mjs
  516ms  scripts/check-perf-budget.test.mjs
  111ms  scripts/check-plan-shape.test.mjs
  114ms  scripts/check-plural-args.test.mjs
   81ms  scripts/check-plural-calls.test.mjs
  113ms  scripts/check-plural-coverage.test.mjs
  175ms  scripts/check-plural-forms.test.mjs
  126ms  scripts/check-pr-doors.test.mjs
   1.0s  scripts/check-prerender-raw-keys.test.mjs
  105ms  scripts/check-preview-entries.test.mjs
  183ms  scripts/check-render-manifest.test.mjs
  130ms  scripts/check-row-scope.test.mjs
  107ms  scripts/check-scope-order.test.mjs
  122ms  scripts/check-seat-surface.test.mjs
  107ms  scripts/check-server-barrel-imports.test.mjs
  113ms  scripts/check-shot-manifest.test.mjs
   1.1s  scripts/check-source-literals.test.mjs
  471ms  scripts/check-stale-deletions.test.mjs
  119ms  scripts/check-stray-python.test.mjs
  116ms  scripts/check-suite-wiring.test.mjs
  115ms  scripts/check-supply-chain.test.mjs
  19.8s  scripts/check-surface-lanes.test.mjs
   9.1s  scripts/check-surface-subsets-against-base.test.mjs
  116ms  scripts/check-test-collection.test.mjs
  120ms  scripts/check-test-hygiene.test.mjs
   97ms  scripts/check-test-runners.test.mjs
   1.1s  scripts/check-touch-targets.test.mjs
   85ms  scripts/check-translator-construction.test.mjs
  452ms  scripts/check-unrun-tests.test.mjs
  130ms  scripts/check-unused-ratchet.test.mjs
  179ms  scripts/check-upsert-scope.test.mjs
  117ms  scripts/check-web-barrel-imports.test.mjs
  107ms  scripts/check-workflow-routing.test.mjs
  116ms  scripts/check-workflow-shape.test.mjs
  292ms  scripts/check.test.mjs
  181ms  scripts/ci-changes.test.mjs
  178ms  scripts/ci-gate.test.mjs
  121ms  scripts/commitlint-config.test.mjs
  107ms  scripts/cross-branch-collisions.test.mjs
  106ms  scripts/format-check-changed.test.mjs
  143ms  scripts/gate-map.test.mjs
  208ms  scripts/gates-need-their-tools.test.mjs
  595ms  scripts/gen-vendored-index.test.mjs
  232ms  scripts/generated-paths.test.mjs
  115ms  scripts/i18n-placeholders.test.mjs
   1.5s  scripts/land.test.mjs
  104ms  scripts/lib/baseline-slack.test.mjs
  112ms  scripts/lib/flake-report.test.mjs
  101ms  scripts/lib/harness-death-reporter.test.mjs
  143ms  scripts/lib/migration-collisions.test.mjs
   85ms  scripts/lib/migration-file-ids.test.mjs
  110ms  scripts/lib/quarantine-rules.test.mjs
   1.0s  scripts/lib/regenerate-generated.test.mjs
  127ms  scripts/lib/test-collection.test.mjs
  13.1s  scripts/module-callers.test.mjs
  109ms  scripts/new-locale.test.mjs
  108ms  scripts/opaque-document-init.test.mjs
  206ms  scripts/perf/compare.test.mjs
   1.1s  scripts/project-partition-tsc.test.mjs
  103ms  scripts/route-bytes-domains.test.mjs
  122ms  scripts/route-smoke/manifest.test.mjs
  175ms  scripts/route-smoke/run.test.mjs
  128ms  scripts/run-checks.test.mjs
   1.0s  scripts/run-node-tests.test.mjs
  116ms  scripts/static-check-verdict.test.mjs
  116ms  scripts/surface-lane-keys.test.mjs
  235ms  scripts/sweep-baseline.test.mjs
  488ms  scripts/tsc-native.test.mjs
  838ms  scripts/typecheck-closure.test.mjs
  156ms  scripts/typescript-tool.test.mjs
  117ms  scripts/ui-shard-plan.test.mjs
  273ms  scripts/ux-shots.test.mjs
  102ms  scripts/vendor-sqlite-wasm.test.mjs
   1.8s  scripts/verify-changed.test.mjs
```

The other 16 need a module before they can load:

```
scripts/check-esbuild-parses.test.mjs                needs esbuild
scripts/check-i18n-duplicate-keys.test.mjs           needs typescript
scripts/check-i18n-key-domain.test.mjs               needs typescript
scripts/check-i18n-key-families.test.mjs             needs tsx
scripts/check-i18n-keys.test.mjs                     needs tsx
scripts/check-jsx-entities.test.mjs                  needs esbuild
scripts/check-package-scripts.test.mjs               needs typescript
scripts/check-route-bytes.test.mjs                   needs esbuild
scripts/enforcement-wiring.test.mjs                  needs prettier
scripts/gates-fail-on-findings.test.mjs              needs tsx
scripts/gen-app-icons.test.mjs                       needs @resvg/resvg-js
scripts/gen-could-not-run.test.mjs                   needs prettier
scripts/hub-worker-lazy-registry.test.mjs            needs esbuild
scripts/motion-notes-bundle.test.mjs                 needs esbuild
scripts/route-smoke/priming-live.test.mjs            needs playwright
scripts/update-manifest.test.mjs                     needs fflate
```

## Gate scripts that are not member steps

The repo has more gates than `check:members` runs. The plain-node ones that run here:

```
check:tooling:sharded    node scripts/check-tooling-shards.mjs   59.6s, 548 cases in 2 shards
check:schema-migration-parity node scripts/check-schema-migration-parity.mjs 162ms, exit 0
check:identity           node scripts/check-commit-identity.mjs   40ms, exit 0
check:list-scope         node scripts/check-list-scope.mjs        2.3s, exit 0
check:mutating-route-capability node scripts/check-mutating-route-capability.mjs 2.1s, exit 1
```

Two do not: `test:e2e` needs vitest, and `check:land-ready` needs `typescript`.

## What needs an install, and why

- `typescript`: 18 member steps, the barrel and JSX gates, `check:land-ready`. Without it: exit 2,
  "typescript is not installed in this checkout"
- `esbuild`: 7 member steps, the parse, route-bytes and shim gates. Without it: `Cannot find module 'esbuild'`
- `tsx`: 24 member steps whose npm command starts with it, 2 test files that import it. Without it:
  `Cannot find module 'tsx'`, or no `tsx` on PATH
- `vitest`: 4 member steps, `test:e2e`, `check:uncollected-tests`. Without it: `Cannot find module 'vitest/config'`
- `prettier`: `format:check`, 2 test files. Without it: `Cannot find module 'prettier'`
- `knip`, `dependency-cruiser`, `biome`: `check:unused`, `check:deps`, `check:hooks`. Without it:
  "the install (bun install) before this check"
- `@resvg/resvg-js`, `fflate`, `playwright`: `check:gen-app-icons:test`, `update-manifest`,
  `route-smoke`. Without it: `Cannot find module`
- the export build: `check:bundle-budget`. Without it: exit 2, `.next/app-build-manifest.json is absent`
- a GitHub token: `check:close-proof`, `check:migration-collisions`. Without it: exit 2, "no token"

And these never run on a machine that cannot build and render, whatever is in node_modules:
the render sweep (`apps/web/render-preview/sweep/`, needs `build-css-sweep.mjs` and esbuild), the
component harness next door, the vitest suites, the `tsc` project typechecks, and anything that
imports `better-sqlite3`.

## Two mistakes this file exists to stop

**Running a helper by hand is not running the file that calls it.** One test in this repo was
written, its two helpers were exercised in a throwaway script, and the file itself never ran: the call site resolved `<repo>/app/...` instead of `<repo>/apps/web/app/...`, threw ENOENT
and failed CI. The helpers were right. The line joining them was not, and only the file knows
about that line.

**"No node_modules" is not a reason until you know what needs it.** Of four gate failures in one
batch, two were in files that run here in under a second. The install is needed for the
tools in the table above, not for a file that imports `node:fs` and reads the tree.

## Where this sits beside the other two docs

`known-red-baseline.md` records what one full run saw, so a new failure can be told apart from an
old one. `verifying-your-work.md` has the traps: the test command that never loads the file, the
typecheck the box kills. This one answers the question that comes before both: can this command run
at all on this machine.

## Refreshing this list

The member numbers come from `node scripts/run-checks.mjs --json /tmp/v.json`, which records one
verdict per step. The per-file times come from running each `*.test.mjs` once with
`node --test <file>` and timing it. Both are cheap; run them again when `scripts/` grows.

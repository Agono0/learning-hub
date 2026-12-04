# Section 4 gates (S38)

Run on a copy of `feat/section-4-design` at b1af9d258 (`bun install --ignore-scripts`, Node 22, 1 CPU). Each failure was re-run on `origin/main` to say whether it is new. Fixes are in the same commit.

| Gate | Command | Result on the branch | New or pre-existing | Action |
| --- | --- | --- | --- | --- |
| eslint, 289 changed .ts/.tsx/.mjs files | `npx eslint --no-warn-ignored <files>` | 0 errors, 34 warnings (unused vars, e.g. `clearNote`, `livePages`, `addKind`) | n/a | `clearNote` was a real bug (see dom storage row); the rest left, warnings only |
| check:members, 33 sub-checks | each `npm run check:*` in the list | 30 pass; 4 fail, below | | |
| check:i18n | `npm run check:i18n` | FAIL: `ar:capture.i18n.share.recoveredDropped` plural lacks `zero` | New (passes on main) | Fixed: added the `zero` form in `cap-i18n.ar.ts` |
| check:numbers | `npm run check:numbers` | FAIL: direct Intl in `app/capture/share/page.tsx:55`, `CaptureQueuePanel.tsx:50`, `ScanExtrasPanel.tsx:148` | Pre-existing (same 3 on main) | Not fixed |
| check:jsx-scope | `npm run check:jsx-scope` | FAIL: `createImageBitmap` call in `CameraScanPanel.tsx:136` | Pre-existing (same call at :134 on main) | Not fixed |
| check:route-bytes | `npm run check:route-bytes` | FAIL: `/capture/share` grew 50 KB (1959 to 2009 KB) | New (passes on main) | Not fixed, `/capture/share` is a capture slice file. Move the new tool panels behind `next/dynamic` or re-baseline with a reason |
| lane registry, lane duplicate keys | `check:dupe-keys`; `tests/i18n-lane-registry.test.ts`, `i18n-lanes.test.ts` | pass | | |
| check:parses, stray-python, handler-reachability, route-wiring, duplicate-exports, export-ambiguity, barrel-imports, scripts, api, route-baseline, honest-refusal, anonymous-refusal, scope-order, arabic, client-graph, shim-exports, touch-targets, workflow-routing, callers, spec, tests, supply-chain, direction, migration-order, platform-mobile, merge-reverts, motion-numbers, render-manifest | `npm run check:*` | pass | | |
| vitest dom, 32 files matching capture, settings, load-failure, share, kiosk, i18n (no aura or motion dom file exists) | `vitest run --config vitest.dom.config.ts` | 164 of 168 pass, 4 fail in 3 files | New (all 3 files pass on main, 14 of 14) | Fixed, below |
| dom `capture-settings-storage` (2 tests) | same | the "Cleared. Freed ..." and "no offline cache" notes never rendered: `CaptureSettingsPanel` set `clearNote` and never showed it | New, real bug | Fixed in `CaptureSettingsPanel.tsx`: note shown in the storage row, also after the state returns to ok |
| dom `capture-share-handoff-drain` | same | test expected "1 more was refused"; copy is now "1 more share was refused" | New, stale test | Test regex updated |
| dom `capture-share-tools` | same | first Record press now shows the microphone consent question; test expected the no-microphone line at once | New, stale test | Test clicks Allow after Record |
| core vitest, 80 files matching capture, motion, i18n, lane | `vitest run <files>` in packages/core | 993 of 994 pass; `capture-settings-home.test.ts` "takes no key the merged catalog already owns" fails | New (file does not exist on main) | Test compared the lane with a merged catalog that includes the lane; now checks every key still resolves to this lane's text, en and ar |

Not run: full `npm run lint` (changed files only), the whole dom and core suites (only the files listed), `typecheck`, `test:ui`, e2e.

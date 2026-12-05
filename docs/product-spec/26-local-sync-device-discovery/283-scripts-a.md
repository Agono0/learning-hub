# Local Sync Spec Entries - Scripts A

**Status:** reachable - `apps/web/src/server/pinned-fetch-node.ts` exists and the import graph reaches it; `apps/web/tests/pinned-fetch-node.test.ts` imports it; not driven in a browser.

Local-sync and device-discovery entries for the local-sync lane. Batch 165, file 1 of 3: the pinned Node fetch and the repo scripts vein opens. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1291 Pinned Node fetch contract

What it does: Connect-time address pinning for outbound fetches on Node (Next server and any Node host). createPinnedNodeFetch() returns a fetch-shaped function on node:http(s).request: the hostname is resolved by our lookup, every returned address is checked, and the socket opens to that exact validated address. The URL's original hostname stays in the Host header, TLS SNI and certificate verification, so HTTPS validates against the name, not the IP. If any answer is private, loopback or link-local the request is refused (never a partial fallback), with no fallback to global fetch on refusal or error.

Repo placement: `apps/web/src/server/pinned-fetch-node.ts` (imported only from src/instrumentation.ts, never from handler code, so it stays out of browser and native worker bundles).

Rules:

- Documented deliberate divergences from global fetch: redirects never followed (the 3xx response is returned; callers re-validate each hop); compressed bodies decompressed as a stream so the byte cap applies to the DECOMPRESSED size; accept-encoding defaults to identity; init.signal destroys the socket; agent:false (no keep-alive pooling, every request validates afresh); only GET and HEAD without a body.
- Private/loopback/link-local answers refuse the request outright.
- Node only.

Acceptance:

- [x] Address-pinned connect with per-answer validation
- [x] Recorded divergence list (redirects, decompression, signal, pooling, methods)

Baseline: Implemented. Pinned Node fetch shipped.

Dependencies: bounded-fetch (isPrivateAddress); instrumentation entry.

Cross-references: DISC-1073 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: DNS-rebinding defense: validation happens per resolved address at connect time, not per hostname at request time.

### DISC-1292 Check package scripts guard contract

What it does: Script-drift guard (the file cites F-02 and a fix-plan section, recorded descriptively), run via npm run check:scripts. Fails CI when a root script of the form `npm run X --workspace Y` names a script X that the workspace's package.json does not define - the class of silent no-op that worker:deploy shipped with. Also warns (non-fatal) when a top-level scripts/ file is referenced by no npm script, no doc and no sibling script - one-off utilities belong in scripts/archive/.

Repo placement: `scripts/check-package-scripts.mjs` (88 lines).

Rules:

- Fatal: workspace script references that resolve to nothing.
- Non-fatal: unreferenced top-level scripts (archive candidates).
- Doc-count pins activate here per the file header.

Acceptance:

- [x] Fatal drift detection for workspace script refs
- [x] Non-fatal unreferenced-script warning

Baseline: Implemented. Script-drift guard shipped.

Dependencies: scripts/archive directory (the recorded home for one-offs).

Notes: A guard that exists because a silent no-op deploy script once shipped.

### DISC-1293 Curriculum docs generator contract

What it does: Regenerates the published curriculum artifacts from the code (single source of truth). Run after changing the LHCF schema, exercise types or prompts via npm run docs:curriculum. Writes docs/curriculum/lhcf.schema.json (JSON Schema for editors, validators, or an AI) and docs/curriculum/PROMPT.md (the copy-paste prompt). packages/core/tests/curriculum-docs.test.ts fails when they are stale.

Repo placement: `scripts/gen-curriculum-docs.ts` (22 lines).

Rules:

- Code is the source of truth; docs are regenerated, never hand-edited.
- Staleness is CI-enforced by the curriculum-docs test.

Acceptance:

- [x] Two generated artifacts (schema JSON, prompt markdown)
- [x] Staleness test gate

Baseline: Implemented. Curriculum docs generator shipped.

Dependencies: LHCF curriculum core entries (the schema and prompt sources).

Cross-references: PLAT-1287 is a duplicate test-side entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The publish path for the curriculum format: change code, run the script, commit both.

### DISC-1294 APK delta generator contract

What it does: Per-ABI APK delta generation for the OTA stretch goal (the file cites O1-21, recorded descriptively). Wraps the bsdiff CLI to produce a binary delta between the previous release's APK and the new per-ABI APK, and writes a machine-readable size report next to the patches. The client currently always falls back to the full APK; the measured sizes decide whether the on-device patch apply path is worth building - that decision belongs to docs/updates.md and the nightly release notes, not to this script.

Repo placement: `scripts/generate-apk-delta.mjs` (165 lines; generate-apk-delta.d.mts is its type declaration).

Rules:

- bsdiff-based binary deltas per ABI.
- Machine-readable size report beside the patches.
- Client falls back to full APK today; the script only measures.

Acceptance:

- [x] Per-ABI bsdiff deltas with size reports
- [x] Recorded measurement-only scope

Baseline: Implemented. APK delta generator shipped.

Dependencies: native workflow APK matrix (the per-ABI inputs); DISC-1303 nightly pipeline (the consumer).

Cross-references: Duplicate of PLAT-1290 (canonical) for the same script; DISC-647 covers the test file.

Notes: Classic measurement-first stretch goal: generate the numbers before building the apply path.

### DISC-1295 New feature scaffolder contract

What it does: Scaffolds a complete, wired-up feature in one command: npm run new:feature -- kebab-name [--title "Human Title"] [--group Learn|Explore|Discipline|"Create & Analyze"] [--no-page]. Generates (and never overwrites): the core domain module and its public entry barrel, a unit test skeleton, the runtime-neutral handler, the Next.js route shim for the web target, and the page.

Repo placement: `scripts/new-feature.mjs` (257 lines).

Rules:

- One command produces the full vertical slice: core, test, handler, route shim, page.
- Never overwrites existing files.
- Group flag constrains to the recorded nav groups.

Acceptance:

- [x] Full-slice scaffolding with no-overwrite guarantee
- [x] Recorded flag surface

Baseline: Implemented. New feature scaffolder shipped.

Dependencies: hub handlers registry PLAT-1791 (where new handlers land); the core barrel pattern.

Notes: The scaffolder encodes the architecture: every feature is core-first with a runtime-neutral handler.

---

_Batch 165, file 1 of 3. Entries DISC-1291 through DISC-1295. Sources: apps/web/src/server/pinned-fetch-node.ts, scripts heads (check-package-scripts.mjs, gen-curriculum-docs.ts, generate-apk-delta.mjs, new-feature.mjs), 2026-11-29._

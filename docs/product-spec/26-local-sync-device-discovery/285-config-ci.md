# Local Sync Spec Entries - Config and CI

Local-sync and device-discovery entries for the local-sync lane. Batch 165, file 3 of 3: web config files and the GitHub workflows. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1301 Next config contract

What it does: The web app's Next config. Bakes the app version into the bundle for Settings > Updates (read from apps/web/package.json at config time; falls back to '' so the UI shows a neutral "dev" label when the file cannot be read). ONE app, two build targets, selected by LEARNING_HUB_TARGET - including the Tauri-only aliasing that points shimmed modules at platform/shims.

Repo placement: `apps/web/next.config.ts` (116 lines).

Rules:

- Version comes from package.json at config time; unreadable means neutral dev label.
- LEARNING_HUB_TARGET selects the build target; shim aliasing is Tauri-only.

Acceptance:

- [x] Version baking with dev fallback
- [x] Two-target build selection with Tauri-only shim aliasing

Baseline: Implemented. Next config shipped.

Dependencies: Tauri shims directory PLAT-1806; updates settings PLAT-1783 (the version consumer).

Notes: The aliasing rules that make the shims real live here, not in the shim files.

### DISC-1302 PostCSS config contract

What it does: The web app's PostCSS config: a single plugin, @tailwindcss/postcss. Five lines, no custom transforms.

Repo placement: `apps/web/postcss.config.mjs` (5 lines).

Rules:

- Exactly one plugin: @tailwindcss/postcss.

Acceptance:

- [x] Single-plugin PostCSS pipeline

Baseline: Implemented. PostCSS config shipped.

Dependencies: Tailwind; globals.css (the clay surfaces).

Cross-references: Duplicate of PLAT-1460 (canonical) for the same subject under a spelling variant.

Notes: Recorded for completeness: the styling pipeline has exactly one moving part.

### DISC-1303 CI workflow contract

What it does: The CI workflow. No paths-ignore, deliberately: the aggregate gate job (named like the old single job) is the required status check, and a path-ignored run is never created at all - a docs-only PR would sit forever waiting for a check that never reports. Docs-only changes cost one green run; that is the price of a required gate. The nightly pipeline still detects an unchanged export and publishes nothing, so a docs-only main push ships zero bytes.

Repo placement: `.github/workflows/ci.yml` (350 lines).

Rules:

- No paths-ignore; the aggregate gate always reports.
- Runs on push to main, pull requests, and manual dispatch.

Acceptance:

- [x] Always-reporting required gate
- [x] Recorded no-paths-ignore rationale

Baseline: Implemented. CI workflow shipped.

Dependencies: nightly pipeline DISC-1304 (the unchanged-export detection).

Notes: The comment preserves the reasoning: a green docs-only run is cheaper than a stuck PR.

### DISC-1304 Nightly OTA workflow contract

What it does: Nightly delta-OTA release pipeline (the file cites Epic O1-08, recorded descriptively). Every night (or on demand): build the web export, the Windows installer and the per-ABI Android APKs; hash the .next-tauri export into a signed content-addressed manifest via scripts/update-manifest.mjs; diff against the previous nightly to emit hot-update patch bundles; then tag nightly-YYYYMMDD-sha and publish everything (manifest, pointer, patches, installer, APKs, latest.json) as a GitHub prerelease. Jobs: meta (version, monotonic shell version, native-changed detection), android (per-ABI matrix, keystore-guarded), nightly (web export plus Windows installer, consuming the APK artifacts).

Repo placement: `.github/workflows/nightly.yml` (756 lines).

Rules:

- Tag format nightly-YYYYMMDD-sha.
- Meta job computes the monotonic shell version and native-changed flag.
- APKs build per-ABI and flow to the nightly job as artifacts.

Acceptance:

- [x] Full nightly pipeline: build, manifest, delta, tag, prerelease
- [x] Recorded job topology

Baseline: Implemented. Nightly OTA workflow shipped.

Dependencies: DISC-1298 OTA manifest generator; DISC-1294 APK delta generator.

Notes: The publish half of the delta-OTA system; the client side is the updates service family.

### DISC-1305 Native and promote workflows contract

What it does: Two workflows. Native check (native-check.yml, 69 lines): closes the hole where native.yml runs only on main/tags, so no PR ever compiles the Rust shell, and cargo build skips inline #[cfg(test)] modules - a test-only compile error could reach main green (the file records PR #112's red Windows build). Path-filtered to shell-affecting changes so UI-only and docs-only PRs pay nothing. Native apps (native.yml, 282 lines): builds the Windows installer and per-ABI Android APKs (arm64-v8a, armeabi-v7a, x86_64; fail-fast disabled so one failing ABI does not cancel the others) from a single web-export job whose artifact feeds downstream jobs. Promote channel (promote.yml, 163 lines; the file cites Epic O1-11, recorded descriptively): points beta or stable at an already-built, already-signed release WITHOUT rebuilding - "re-tag the pointer, keep the artifacts" - via the fixed channel-pointers release holding nightly.json/beta.json/stable.json that clients poll.

Repo placement: `.github/workflows/native-check.yml`, `.github/workflows/native.yml`, `.github/workflows/promote.yml`.

Rules:

- Native check is PR-scoped and path-filtered to shell-affecting files.
- Native apps builds one web export and fans it out; per-ABI APK matrix, no fail-fast.
- Promotion mutates pointer assets only; artifacts are never rebuilt.

Acceptance:

- [x] PR-time native compile check with path filtering
- [x] Single-export fan-out native builds
- [x] Pointer-only channel promotion

Baseline: Implemented. Native and promote workflows shipped.

Dependencies: DISC-1304 (the nightly whose artifacts get promoted); update pointer schema in core update.

Notes: Promotion as pointer-flip is what makes beta/stable releases byte-identical to their source nightly.

---

_Batch 165, file 3 of 3. Entries DISC-1301 through DISC-1305. Sources: apps/web/next.config.ts, apps/web/postcss.config.mjs, .github/workflows heads (ci.yml, native-check.yml, native.yml, nightly.yml, promote.yml), 2026-11-29._

# 07.08 Design marketplace: theme packaging and updates

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/core/tests/online-theme-package.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/online/index.ts` (`communityItemSchema` with `deck` and `course` kinds), `apps/worker/src/index.ts` (signed publish, 512 KB body cap, `filterContentSafety`) and `packages/core/src/design-tokens/index.ts` (CSS custom property parsing). Everything below is our design unless a Sources line says otherwise.

### MKT-700 Theme package format

- **Parent / sub-features:** child of MKT-002, children MKT-700.1 (manifest), MKT-700.2 (tokens file), MKT-700.3 (assets)
- **What it does:** A theme is a single signed package with a manifest, one token file and a bounded set of assets, so install is one request and verification is one hash check.
- **Rules and edge cases:**
  - 1. Package contents: `manifest.json`, `tokens.json`, optional `assets/` folder and an optional `print.json`.
  - 2. The manifest declares id, name, version, author, licence, palette base, token families used and a SHA-256 of each file.
  - 3. `tokens.json` may only contain custom properties that already exist in the app's token families; an unknown property fails validation with its name.
  - 4. Assets are limited to a preview image, a light and dark thumbnail and an optional background, each under 400 KB, PNG or SVG only.
  - 5. The whole package must stay under 2 MB, below the worker's 512 KB request body only after compression; larger packages must use the chunked upload path.
  - 6. The package is signed at publish and verified at install; a hash mismatch refuses the install and names the file.
  - 7. A package never contains executable code, scripts or remote URLs.
- **Data:** `ThemePackage` manifest schema, per file hashes.
- **API and events:** events `theme.package.published`, `theme.package.rejected` with reason.
- **UI:** package upload with a per file validation list.
- **Repo placement:** core `packages/core/src/online/theme-package.ts` (new), worker validation in `apps/worker/src/index.ts`, schema alongside `communityItemSchema` in `packages/core/src/online/index.ts`.
- **Dependencies:** MKT-002, MKT-100.
- **Acceptance:**
  - [ ] Unknown token properties are rejected with their name.
  - [ ] Asset limits are enforced per file and in total.
  - [ ] Hash mismatch refuses install.
  - [ ] No executable content can pass validation.
- **Test plan:** unit (schema validation, hash check), handler (publish a package with an unknown token and a bad hash), manual script (install a valid package).
- **Sources:** our design.
- **Baseline:** `[x]` `communityItemSchema` in `packages/core/src/online/index.ts` covers deck and course kinds with a signed publish path in `apps/worker/src/index.ts`; a theme kind does not exist.
- **Arabic and RTL:** The manifest declares whether the theme ships an RTL variant; a theme without one is installed but marked as not RTL tuned.

### MKT-701 Version rules for themes

- **Parent / sub-features:** child of MKT-700, children MKT-701.1 (major), MKT-701.2 (minor), MKT-701.3 (patch)
- **What it does:** Theme versions follow three rules that tell an installed user whether an update will change how their pages look.
- **Rules and edge cases:**
  - 1. Patch: fixes a value inside an existing token, no new tokens, no layout effect beyond color or spacing correction.
  - 2. Minor: adds tokens from families the theme already used, or adds an optional print set; existing pages must look the same.
  - 3. Major: changes the palette base, removes a token, or changes the print set in a way that alters exported documents.
  - 4. The publisher picks the bump and the system checks it: a diff that removes a token while claiming a minor bump is rejected with the removed names.
  - 5. A major version installs beside the old one, so a page keeps the version it was designed with until the user migrates.
  - 6. Pre-release versions are allowed for the publisher's own testing and never appear in browse.
  - 7. The version is semantic `major.minor.patch` with no build metadata in the id.
- **Data:** `version` field, `previousVersion` and a computed token diff.
- **API and events:** events `theme.version.rejected` with the diff summary.
- **UI:** version field with an automatic diff preview before publish.
- **Repo placement:** core `packages/core/src/online/theme-package.ts` (extended).
- **Dependencies:** MKT-700.
- **Acceptance:**
  - [ ] Bump level is checked against the token diff.
  - [ ] Major versions install side by side.
  - [ ] Pre-releases never appear in browse.
  - [ ] Removed tokens are named in the rejection.
- **Test plan:** unit (diff classification on fixtures), handler (publish a mislabelled bump).
- **Sources:** our design.
- **Baseline:** `[ ]` no theme versioning.
- **Arabic and RTL:** Version strings stay left to right inside RTL text.

### MKT-702 Theme update and rollback

- **Parent / sub-features:** child of MKT-701, children MKT-702.1 (update notice), MKT-702.2 (apply), MKT-702.3 (rollback)
- **What it does:** An installed theme shows when an update exists, applies a patch or minor update automatically when the user allows it, and can be rolled back to the previous version in one step.
- **Rules and edge cases:**
  - 1. Patch and minor updates apply automatically only if the user chose automatic updates for that theme; the default is to ask.
  - 2. Major updates never apply automatically and show what will change.
  - 3. Applying an update re-renders open pages within one frame of the token swap, with no reload.
  - 4. The previous version stays installed for 30 days for rollback, then is removed.
  - 5. Rollback restores the previous version and the print set together, never one without the other.
  - 6. An update that fails contrast checks (MKT-004) does not apply and says which pair failed.
  - 7. Update checks happen on app open and at most once per day.
- **Data:** `installedThemes` with `autoUpdate`, `previousVersion`, `previousExpiresAt`.
- **API and events:** events `theme.updated`, `theme.rolledback`.
- **UI:** update row in the theme list with what changed and two actions.
- **Repo placement:** theme store module in the web app, package logic in core.
- **Dependencies:** MKT-700, MKT-701, MKT-004.
- **Acceptance:**
  - [ ] Major updates never auto-apply.
  - [ ] Rollback restores tokens and print set together.
  - [ ] A failing update does not apply.
  - [ ] Update check runs at most daily.
- **Test plan:** handler (apply, fail, rollback), UI (open page re-render without reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no theme store or update path.
- **Arabic and RTL:** Update notices are translated; rollback restores the RTL variant too when the theme ships one.

### MKT-703 Deprecation and removal

- **Parent / sub-features:** child of MKT-702, children MKT-703.1 (deprecation), MKT-703.2 (removal), MKT-703.3 (installed copies)
- **What it does:** A publisher can deprecate a theme with a reason and a successor, and the marketplace removes a theme without breaking pages that already use it.
- **Rules and edge cases:**
  - 1. Deprecation keeps the theme installable but marks it in browse and in the installed list with the reason and the successor id.
  - 2. Removal hides the theme from browse and stops new installs; installed copies keep working.
  - 3. A removed theme still resolves its tokens for existing pages for as long as the page exists.
  - 4. A page using a removed theme shows a small notice in edit mode only, never to readers.
  - 5. The publisher can withdraw a deprecation within 7 days.
  - 6. Removal for a moderation reason (MKT-203) is immediate and shows the moderation reason instead of the publisher's.
  - 7. A successor must be a published theme of the same publisher or one they name with permission.
- **Data:** `status: published|deprecated|removed`, `deprecationReason`, `successorId`.
- **API and events:** events `theme.deprecated`, `theme.removed`.
- **UI:** badges in browse and the installed list with a link to the successor.
- **Repo placement:** marketplace metadata module.
- **Dependencies:** MKT-702, MKT-203.
- **Acceptance:**
  - [ ] Removed themes still resolve for existing pages.
  - [ ] Removal stops new installs only.
  - [ ] Moderation removal overrides the publisher reason.
  - [ ] Deprecation is reversible within 7 days.
- **Test plan:** handler (install after removal, render a page on a removed theme), UI (badges).
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace status model.
- **Arabic and RTL:** Badges and reasons are translated; successor links keep their label direction.

### MKT-704 Forking and credit

- **Parent / sub-features:** child of MKT-700, children MKT-704.1 (fork), MKT-704.2 (credit), MKT-704.3 (licence)
- **What it does:** A user can fork a theme into their own copy, and the fork keeps a visible credit line to the original and its licence.
- **Rules and edge cases:**
  - 1. A fork copies tokens and print set, never the original id; the new id is generated and the manifest records `forkedFrom`.
  - 2. The fork shows the original author and licence on its detail page and in the export metadata of documents it styles.
  - 3. A theme published under a licence that forbids derivatives cannot be forked; the button is disabled with the licence name.
  - 4. The original author is notified once when a fork is published, with a link, and cannot block it unless the licence forbids it.
  - 5. A fork never inherits updates from the original; the user can pull changes manually and sees a diff first.
  - 6. Deleting a fork never affects the original; deleting the original never affects a fork.
  - 7. Credit cannot be removed from a fork by editing the manifest; the field is derived from the fork chain.
- **Data:** `forkedFrom`, `licence`, `forkChain`.
- **API and events:** events `theme.forked`, `theme.fork.published`.
- **UI:** fork action with a licence line and a credit block on the detail page.
- **Repo placement:** marketplace metadata module, package builder.
- **Dependencies:** MKT-700, MKT-200.
- **Acceptance:**
  - [ ] Fork ids are new and credit is derived.
  - [ ] Forbidding licences block forking.
  - [ ] Updates never flow automatically.
  - [ ] Deleting either side leaves the other intact.
- **Test plan:** handler (fork, delete, licence block), UI (credit block, disabled button reason).
- **Sources:** our design.
- **Baseline:** `[ ]` no forking.
- **Arabic and RTL:** Credit text is translated and mirrors; author names keep their own direction.

### MKT-705 Package size and asset budget

- **Parent / sub-features:** child of MKT-700, children MKT-705.1 (budgets), MKT-705.2 (measurement), MKT-705.3 (rejection)
- **What it does:** Sets hard budgets for theme packages and measures them at publish, so a theme never slows down a page or an export.
- **Rules and edge cases:**
  - 1. Budgets: tokens file under 32 KB, total assets under 1.2 MB, package under 2 MB, and at most 6 assets.
  - 2. SVG assets must be under 100 KB each and must not contain script or external references; those are rejected.
  - 3. Measurement happens on the uncompressed bytes, not the transfer size.
  - 4. A package over budget is rejected with the exact file and its size, and the publish dialog shows the budget beside each file.
  - 5. Print sets add at most 4 KB.
  - 6. A theme may reference the app's own bundled images by id instead of shipping its own, and those do not count against the budget.
  - 7. Budgets are enforced on the worker, not only in the browser.
- **Data:** package measurement report.
- **API and events:** events `theme.package.rejected` with `budgetExceeded`.
- **UI:** per file size against budget in the publish dialog.
- **Repo placement:** worker validation in `apps/worker/src/index.ts`, core package module.
- **Dependencies:** MKT-700.
- **Acceptance:**
  - [ ] All four budgets are enforced server side.
  - [ ] Script bearing SVG is rejected.
  - [ ] Rejection names the file and size.
  - [ ] Bundled image references are free.
- **Test plan:** unit (measurement, SVG scan), handler (publish over budget).
- **Sources:** our design.
- **Baseline:** `[x]` `apps/worker/src/index.ts` enforces a 512 KB request body cap; theme budgets do not exist.
- **Arabic and RTL:** Budgets are size only; messages are translated.

### MKT-706 Install manifest and integrity

- **Parent / sub-features:** child of MKT-700, children MKT-706.1 (install record), MKT-706.2 (integrity), MKT-706.3 (offline)
- **What it does:** Every installed theme has a local record of what was installed, from where and with which hashes, and the app verifies it before use.
- **Rules and edge cases:**
  - 1. The record holds id, version, source, publisher id, install time, file hashes and the signature.
  - 2. Verification runs on app start for installed themes and on every use in a fresh session; a failed check disables the theme and falls back to the default.
  - 3. A disabled theme keeps its record so the user can see why and reinstall.
  - 4. Themes install and verify offline from a local file the user picks, with the same checks except the publisher signature, which is shown as unverified.
  - 5. The record never stores the theme's full token file twice; it references the installed copy.
  - 6. An install from an unverified source is marked in the theme list until the user removes the mark by reinstalling a signed version.
  - 7. Integrity failure never deletes the user's pages or their theme choice; it only falls back for rendering.
- **Data:** `themeInstallRecord` array in local storage plus the installed files in the app cache.
- **API and events:** events `theme.integrity.failed`.
- **UI:** theme list rows show a verified or unverified badge and a reason for disabled rows.
- **Repo placement:** theme store module, cache layer.
- **Dependencies:** MKT-700, MKT-600.
- **Acceptance:**
  - [ ] Verification runs at start and per session.
  - [ ] Failure disables rendering only, never data.
  - [ ] Offline local install is marked unverified.
  - [ ] Disabled rows explain why.
- **Test plan:** handler (tamper a token file, check fallback), manual script (install from a local file, go offline).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/plugin.ts` and `plugin-loader.ts` handle plugin loading with signatures; themes are not covered.
- **Arabic and RTL:** Badges and reasons are translated; hashes stay left to right.

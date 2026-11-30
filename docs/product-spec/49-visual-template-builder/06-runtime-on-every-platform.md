# 49.06 Visual template builder: the runtime on web, mobile and desktop

Repo checked at branch head `docs/product-spec-1`. Template: `../00-entry-template.md`. Everything below is our design. Platform facts come from the repo: the native apps are Tauri shells around the static web export (`apps/native/src-tauri/tauri.conf.json`, `docs/native.md`, `docs/updates.md`), with Windows and Android targets present (`apps/native/src-tauri/gen/android`). The web app also installs as a PWA (`apps/web/public/manifest.webmanifest`, `sw.js`, per `../16-mobile-native-accessibility/`). So one renderer written in TypeScript serves all three, and no template needs a native implementation.

### VTB-600 Shared renderer

- **Parent / sub-features:** root of area. Children VTB-600.1 (pure layout model), VTB-600.2 (React adapter), VTB-600.3 (style compiler), VTB-600.4 (container measurement)
- **What it does:** Turns a template document into a screen. The same code draws the builder canvas, the learner's page, the preview and the template screenshots.
- **Rules and edge cases:**
  - 1. The renderer has three steps: resolve (merge style layers and breakpoints into a flat style per node, evaluate bindings), compile (turn typed values into CSS custom properties and classes scoped to the template root), draw (components from the widget registry).
  - 2. Resolve and compile are pure functions in core, so they run in tests without a browser.
  - 3. All generated CSS is scoped under one template root element, so a template cannot restyle the app around it. A test renders a hostile template and compares the app chrome pixel for pixel.
  - 4. The renderer reads container width through a resize observer on the template root and picks breakpoints from it (VTB-130 rule 6).
  - 5. The renderer outputs no inline event handlers and no `dangerouslySetInnerHTML`. Text goes through the run model (VTB-131). A lint rule fails the build on either.
  - 6. The same document and the same inputs give the same output on every platform. Differences (fonts, safe areas) come only from the platform shell.
  - 7. A node that throws while rendering is replaced by a placeholder in an error boundary, so the rest of the page still draws (VTB-620).
- **Data:** none.
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** core `packages/core/src/template-runtime/resolve.ts`, `compile.ts` (new); web `apps/web/src/components/template-runtime/TemplateRenderer.tsx` (new).
- **Dependencies:** VTB-100, VTB-120, VTB-130, VTB-300.
- **Acceptance:**
  - [ ] Hostile template cannot change app chrome.
  - [ ] Same document renders equal structure on web, the desktop shell and the Android shell (a manual script plus a snapshot of the resolved model).
  - [ ] Lint blocks `dangerouslySetInnerHTML` in the runtime folder.
- **Test plan:** unit (resolve, compile), snapshot, visual (three widths), manual (Android emulator, Windows build; not run in this spec).
- **Sources:** our design. Webstudio compiles its project data into a framework app at publish time (architecture article, verified); we render at runtime from data instead, because installed templates must update without a rebuild and without shipping code.
- **Baseline:** `[ ]`. Page dashboards render with React in `apps/web/src/components/dashboard/widgets.tsx` (per `../06-page-designer/39-page-templates.md`).
- **Arabic and RTL:** The root element carries `dir` and `lang` from the template language, and logical properties do the mirroring.

### VTB-610 Offline use

- **Parent / sub-features:** child of VTB-600
- **What it does:** An installed template works with no connection: all files and assets are local, and data sources read the local database.
- **Rules and edge cases:**
  - 1. Install stores the whole package locally. No file is fetched at render time.
  - 2. The renderer makes no network request. A test blocks the network and renders each starter template.
  - 3. Update checks fail quietly offline and show the last check time (VTB-521).
  - 4. A pending update downloaded earlier can be applied offline.
  - 5. The details page and change log work offline from the stored manifest.
- **Data:** local only.
- **API and events:** none.
- **UI:** offline indicator only on the update line.
- **Repo placement:** as VTB-600.
- **Dependencies:** VTB-440.
- **Acceptance:**
  - [ ] Starter templates render with the network blocked.
  - [ ] A downloaded update applies offline.
- **Test plan:** UI with network blocked.
- **Sources:** product rule "Local first" in `../00-README.md`.
- **Baseline:** `[~]` PWA offline shell exists.
- **Arabic and RTL:** No direction-specific behavior.

### VTB-620 Failure states in the runtime

- **Parent / sub-features:** child of VTB-600. Children VTB-620.1 (unknown widget), VTB-620.2 (newer schema), VTB-620.3 (widget crash), VTB-620.4 (missing data), VTB-620.5 (broken package)
- **What it does:** Defines what a learner sees when something is wrong, so a template never shows a blank screen or a raw error.
- **Rules and edge cases:**
  - 1. **Unknown widget kind** (app older than template): a placeholder card "This part needs a newer version of the app" with the widget name. Other nodes render.
  - 2. **Deprecated widget**: renders through its `replacedBy` mapping.
  - 3. **Newer schema** than the app knows: the page is not drawn. A screen says the app needs an update, and offers to open the last working version when a snapshot exists (VTB-530).
  - 4. **Widget crash**: placeholder with a retry action. The crash is logged locally (no content) for the learner's own diagnostics view.
  - 5. **Missing data** (a mapped deck was deleted): the widget shows its empty state with a "choose a deck" action.
  - 6. **Broken package** (hash failure on a stored file): the template opens in a "needs repair" state and offers to fetch it again from the channel or to restore from the snapshot.
  - 7. Messages are localized and never show stack traces or file paths.
- **Data:** none.
- **API and events:** local `template.runtime.error` (never sent anywhere).
- **UI:** placeholder cards and full-page states.
- **Repo placement:** `template-runtime/Placeholders.tsx`, error boundary in the renderer.
- **Dependencies:** VTB-600.
- **Acceptance:**
  - [ ] Each of the six states has a test that reaches it.
  - [ ] No state shows a raw error.
- **Test plan:** unit, UI per state.
- **Sources:** our design. Pattern follows `../06-page-designer/73-block-fails-to-render.md` (existing spec entry on the same problem for learner-side blocks).
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Messages localized in Arabic.

### VTB-630 Performance budget

- **Parent / sub-features:** child of VTB-600. Children VTB-630.1 (budgets), VTB-630.2 (windowing), VTB-630.3 (data source cost)
- **What it does:** Keeps templates fast on a low-end phone.
- **Rules and edge cases:**
  - 1. Budgets (proposals to be measured): first render of a 500 node page under 300 ms on a mid-range phone (`unknown` which device class the team tests; to be fixed at implementation), editor typing latency under 16 ms (matches the global rule in `../00-README.md`), update apply for a 5 MB package under 3 seconds.
  - 2. Lists and tables over 200 rows use windowing (`apps/web/src/lib/use-windowed-list.ts` is the starting point).
  - 3. Data sources count against a per-page budget of 20 calls (VTB-340) and cache per page view.
  - 4. Images are decoded at display size, not full size.
  - 5. The renderer does not re-resolve styles for nodes whose inputs did not change (memoization by node id and revision).
  - 6. A template that breaks a budget in the creator's preview shows a performance warning with the heaviest nodes (VTB-640).
- **Data:** none.
- **API and events:** none.
- **UI:** warning list in the problems panel.
- **Repo placement:** core `template-runtime/budget.ts` (new).
- **Dependencies:** VTB-600.
- **Acceptance:**
  - [ ] Budgets are tests with fixtures, not claims.
  - [ ] Windowing keeps scroll position on update.
- **Test plan:** benchmark test with a recorded baseline (vitest bench or equivalent, `unknown` which the repo uses), manual on a real phone.
- **Sources:** product rule on performance in `../00-README.md`. Numbers are proposals.
- **Baseline:** `[~]` windowing hook exists.
- **Arabic and RTL:** Windowed lists in RTL are tested.

### VTB-640 Accessibility in templates

- **Parent / sub-features:** child of VTB-600. Children VTB-640.1 (roles and names), VTB-640.2 (contrast), VTB-640.3 (focus order), VTB-640.4 (target size), VTB-640.5 (motion), VTB-640.6 (text size)
- **What it does:** Makes accessibility a property of the system, so a creator cannot easily publish something a learner cannot use.
- **Rules and edge cases:**
  - 1. Every widget in the registry declares a role and an accessible name source. A widget without a name shows an error in the problems panel.
  - 2. Contrast is checked on the default state of text and controls against their effective background, using the repo's logic in `packages/core/src/a11y/wcag.ts` (AA: 4.5 normal text, 3.0 large text and controls, per that file). A failure blocks publish. A theme change by the learner (dark mode) is checked for starter templates only; for others the app's palette tokens carry the contrast guarantee.
  - 3. Focus order follows document order unless the creator reorders nodes. Tab order never uses a positive tabindex.
  - 4. Interactive targets are at least 44 px (the 44 px rule is in `wcag.ts`). Smaller ones fail publish.
  - 5. Motion respects reduced motion (VTB-330).
  - 6. Text scales with the learner's text size setting up to 200 percent without clipping. A test renders at 200 percent.
  - 7. Images need alt text or a decorative flag (VTB-160).
  - 8. Screen reader order of a page is exposed as a reading-order list in the creator's preview.
- **Data:** none.
- **API and events:** none.
- **UI:** accessibility checks in the problems panel with go-to actions.
- **Repo placement:** core `template-editor/a11y-checks.ts` (new), using `packages/core/src/a11y/wcag.ts` (verified present).
- **Dependencies:** VTB-280, VTB-300.
- **Acceptance:**
  - [ ] A contrast failure blocks publish.
  - [ ] A 30 px button blocks publish.
  - [ ] Render at 200 percent text shows no clipped text for starters.
- **Test plan:** unit (checks), UI, manual screen reader pass (not run here; no tested matrix exists in the repo per `../16-mobile-native-accessibility/`).
- **Sources:** `packages/core/src/a11y/wcag.ts` (repo, read in the 16 spec's summary). WCAG thresholds are the public standard and are as stated in that file.
- **Baseline:** `[~]` the contrast and target size logic exists; nothing applies it to templates.
- **Arabic and RTL:** The reading-order list mirrors. Accessible names exist per language (VTB-132).

### VTB-650 Arabic and RTL in the runtime

- **Parent / sub-features:** child of VTB-600. Children VTB-650.1 (direction), VTB-650.2 (mirroring), VTB-650.3 (numerals and dates), VTB-650.4 (mixed text)
- **What it does:** Makes every template work in Arabic by default. This is a product requirement.
- **Rules and edge cases:**
  - 1. The template root takes direction from the learner's chosen template language (VTB-132). A template can force a direction per block.
  - 2. Layout mirrors through logical properties (VTB-121). Icons that imply direction (arrows, progress) are marked `mirror: true` in the registry and flip.
  - 3. Numbers and dates use the learner's locale settings (`../13-settings-i18n/`). The Hijri calendar and Eastern Arabic numerals are options, off unless the learner chose them. Nothing is inferred from location.
  - 4. Mixed Arabic and Latin text uses isolation marks around Latin runs (addresses, versions, codes).
  - 5. Charts mirror the order of categories only when the layout is mirrored; time axes follow the locale rule decided in `../13-settings-i18n/` (`unknown` until read).
  - 6. Every starter and every widget has an RTL render test and an Arabic content test.
  - 7. Creator tools show a not-RTL-tuned notice when the manifest has no RTL variant and the document uses a physical-direction asset (for example text inside an image).
- **Data:** none.
- **API and events:** none.
- **UI:** direction toggle in the builder preview.
- **Repo placement:** renderer and widgets.
- **Dependencies:** VTB-121, VTB-132.
- **Acceptance:**
  - [ ] A property test renders random documents in LTR and RTL and checks no physical-direction property was emitted.
  - [ ] Arabic content test per widget.
- **Test plan:** unit, visual (RTL baselines).
- **Sources:** product rule in `../00-README.md`; `../research/gap3-rtl-arabic-locale.md` (existing research file, not re-read for this entry).
- **Baseline:** `[~]` the app has RTL work in other areas.
- **Arabic and RTL:** This entry is the rule.

### VTB-660 Platform differences

- **Parent / sub-features:** child of VTB-600. Children VTB-660.1 (web), VTB-660.2 (Windows), VTB-660.3 (Android), VTB-660.4 (iOS)
- **What it does:** Lists what changes per platform so templates stay the same and the shell absorbs the difference.
- **Rules and edge cases:**
  - 1. **Web and PWA:** the full builder and runtime. Storage in the browser database layer already used by the app. Service worker caches the shell, not template packages (packages live in the local database).
  - 2. **Windows (Tauri):** same web export. File import and export use the native file dialog (the capabilities file grants dialogs, per `../16-mobile-native-accessibility/`). Mouse and keyboard are primary.
  - 3. **Android (Tauri):** same web export. Touch is primary, safe areas and the soft keyboard are handled by the shell (VTB-270 rules). Background update checks are not in the first wave.
  - 4. **iOS:** the repo has a spec entry for iOS (`../25-platform-specific/02-ios.md`); whether an iOS target exists in the app is `unknown` and is not assumed. The renderer needs no change to run there.
  - 5. Hover states do nothing on touch-only input. Pressed states always work.
  - 6. The app's own OTA updates (`docs/updates.md`) are separate from template updates. A template release does not require an app update unless `minAppVersion` says so, and the details page says which.
  - 7. A feature that needs a platform capability (camera) is not in the first wave.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/platform/` shims where needed.
- **Dependencies:** VTB-600.
- **Acceptance:**
  - [ ] A starter template opens on web, the Windows build and an Android build with the same structure (manual script).
  - [ ] Hover-only affordances have a touch equivalent.
- **Test plan:** manual script per platform (not run in this spec), Playwright for web.
- **Sources:** repo files named above (read). iOS status unverified.
- **Baseline:** `[~]` web, Windows and Android shells exist.
- **Arabic and RTL:** The same on all platforms.

# 16. Mobile, native, accessibility and performance

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap7-platform-accessibility-performance.md` (official pages, not tested, vendor policy is not conformance). These entries are tests for our design, not claims about other products. Nothing was run against other products. Duolingo, Anytype, Mochi and Readwise had no accessibility statement in the pages fetched, which is not proof of absence.

### A11-001 Accessibility settings cluster

- **Parent / sub-features:** A11-000 accessibility. Children: A11-002 motion, A11-003 captions and media, A11-004 high contrast.
- **What it does:** One settings group holds reduce motion, captions on by default, hide visually dependent content, high contrast, and larger text. It is a peer of other settings, not hidden inside features.
- **Rules and edge cases:**
  1. Each toggle has a default, a stored value and an OS signal it respects.
  2. The OS reduced-motion signal wins until the user sets an explicit value.
  3. Settings apply without reload and survive sign-out on the same device.
  4. A 'visually dependent content' toggle prefers options that work with a screen reader and never removes content.
  5. Every toggle is reachable by keyboard and announced with its state.
- **Data:** `user_settings` JSON gets an `accessibility` object (`unknown`: confirm JSON shape in `packages/db/src/schema.ts`). No new migration if stored in the existing JSON.
- **API and events:** `PATCH /api/settings` (`unknown`: confirm the settings handler path under `apps/web/src/server/handlers`).
- **UI:** Settings page group with switches and a live preview line.
- **Repo placement:** `packages/core/src/a11y/` (existing, add `settings.ts`, `new`), UI under `apps/web/app/settings` (`unknown`: confirm), platform hook `apps/web/src/platform/accessibility-watcher.ts` (existing).
- **Dependencies:** LAN-002, ACC-001.
- **Acceptance:**
  - [ ] Toggling each setting changes the page without reload.
  - [ ] The OS reduced-motion setting is honored when no explicit value exists.
  - [ ] All toggles pass a keyboard-only run.
  - [ ] Setting names come from the catalog (I18N-001).
- **Test plan:** Unit tests on resolution order; e2e keyboard run; manual screen reader pass.
- **Sources:** Toggles are our design. Khan-derived material is quarantined and not used. See `../research/gap7-platform-accessibility-performance.md` (official help pages, nothing tested, vendor policy is not conformance). Our design, not a claim of parity.
- **Baseline:** [~] `prefers-reduced-motion` is honored in `apps/web/app/globals.css` (lines 824 and 1036) and `accessibility-watcher.ts` exists. The settings cluster is [ ].
- **Arabic and RTL:** Labels in Arabic, switch direction mirrors in RTL, state text read in the page language.

### A11-002 Reduce motion with explicit override

- **Parent / sub-features:** A11-001.
- **What it does:** Motion follows the OS preference and can be overridden to on or off in settings. Animation libraries read one shared flag.
- **Rules and edge cases:**
  1. Three values: system, reduce, allow.
  2. Page transitions, confetti, progress animations and the ambient effects all read the flag.
  3. Essential motion (a timer ring) becomes a static display, not removed.
  4. The flag is available to canvas and 3D views in JS, not only CSS.
- **Data:** Setting `motion: system|reduce|allow` in the accessibility object.
- **API and events:** None new. Reads `matchMedia('(prefers-reduced-motion: reduce)')`.
- **UI:** A three-way control under A11-001.
- **Repo placement:** `apps/web/app/globals.css`, `apps/web/src/lib/motion.tsx` (existing, `unknown` how it reads the flag), `apps/web/src/lib/gsap.ts` (existing).
- **Dependencies:** A11-001.
- **Acceptance:**
  - [x] CSS honors the OS reduced-motion signal (lines 824 and 1036 of globals.css).
  - [ ] With motion set to reduce, no GSAP tween runs in a test page.
  - [ ] The timer shows a static ring under reduce.
- **Test plan:** Unit test on the flag; e2e with emulated media; manual.
- **Sources:** Our design. Khan-derived material is quarantined and not used. See `../research/gap7-platform-accessibility-performance.md` (official help pages, nothing tested, vendor policy is not conformance).
- **Baseline:** [~] CSS side exists. JS animation paths unverified.
- **Arabic and RTL:** None specific. Mirrored animations are covered by I18N-004.

### A11-003 Captions and transcripts for all audio and video

- **Parent / sub-features:** A11-001. Related: audio features.
- **What it does:** Every built-in audio or video item has captions or a transcript. Captions default on. Users can download a transcript.
- **Rules and edge cases:**
  1. Authored media requires a caption file before it can be published to a course.
  2. Text-to-speech output has its text visible and selectable.
  3. Captions follow the content language, and the UI language only changes the controls.
  4. Missing captions block publishing and show the item in a fix list.
- **Data:** Caption track fields on media items (`new`). Migration 040 or later.
- **API and events:** `GET /api/media/:id/transcript`.
- **UI:** Caption toggle and transcript panel.
- **Repo placement:** `packages/core/src/media/` (`unknown`: confirm folder), authoring checks in `packages/core/src/curriculum/authoring.ts` (existing).
- **Dependencies:** A11-001, area 14 authoring.
- **Acceptance:**
  - [ ] Publishing a course with an uncaptioned video is refused with a list.
  - [ ] A transcript downloads as plain text.
  - [ ] Captions are on by default.
- **Test plan:** Unit test on the publish check; manual.
- **Sources:** Coursera and edX caption policies in `../research/gap7-platform-accessibility-performance.md` (official help pages, nothing tested, vendor policy is not conformance) (policy pages, not conformance proof).
- **Baseline:** [ ] Not present, `unknown` for existing media.
- **Arabic and RTL:** Captions render with correct direction and font for Arabic.

### A11-004 High contrast and WCAG checks locked in tests

- **Parent / sub-features:** A11-001.
- **What it does:** A high-contrast display mode raises text, icon and border contrast. Design tokens are tested against WCAG AA in CI.
- **Rules and edge cases:**
  1. Normal text 4.5:1, large text 3:1, UI components 3:1.
  2. Tap and click targets meet the minimum target size.
  3. High contrast works in light, dark and e-ink themes.
  4. Focus rings are visible in every theme.
- **Data:** Setting `contrast: normal|high`.
- **API and events:** None.
- **UI:** Contrast toggle, theme preview.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (existing: `checkWcagContrast`, `isTargetSizeCompliant`), tests `a11y-wcag.test.ts`, `design-token-contrast.test.ts`, `token-contrast.test.ts` (existing), tokens in `apps/web/app/globals.css`.
- **Dependencies:** A11-001.
- **Acceptance:**
  - [x] `checkWcagContrast` and `isTargetSizeCompliant` exist with tests.
  - [ ] A high-contrast token set passes AA in all themes.
  - [ ] Focus ring contrast test exists for each theme.
- **Test plan:** Extend token tests with the high-contrast set; visual diff.
- **Sources:** Notion high-contrast mode in `../research/gap7-platform-accessibility-performance.md` (official help pages, nothing tested, vendor policy is not conformance) (release note, dated 2026-07-30).
- **Baseline:** [x] AA contrast tests exist. [ ] High-contrast mode.
- **Arabic and RTL:** Check Arabic font weight and diacritic legibility in high contrast.

### A11-005 Named screen-reader and browser matrix

- **Parent / sub-features:** A11-000.
- **What it does:** The project publishes which screen reader and browser pairs are tested, and tests them on a schedule. Equations have a readable path.
- **Rules and edge cases:**
  1. The matrix lists NVDA with Chrome, VoiceOver with Safari on iOS and macOS, TalkBack on Android, JAWS with Chrome or Firefox at least once per release line.
  2. Math is rendered with accessible markup, and the app states how it is read.
  3. Failures are tracked as issues with the same priority as the equivalent functional loss.
  4. The matrix is dated and not described as full conformance.
- **Data:** Docs file only.
- **API and events:** None.
- **UI:** An accessibility statement page with the matrix.
- **Repo placement:** `docs/accessibility.md` (`new`), tests `apps/web/tests` (`unknown`: confirm), contract tests `a11y-contract.test.ts`, `a11y-compliance.test.ts` (existing).
- **Dependencies:** A11-001.
- **Acceptance:**
  - [ ] The matrix file exists with dates.
  - [ ] A manual script covers one learning flow per pair.
  - [ ] Math reading is tested with the chosen method.
- **Test plan:** Manual scripts, dated results; automated contract tests stay in CI.
- **Sources:** Our design. Khan-derived material is quarantined and not used. edX policy statement in `../research/gap7-platform-accessibility-performance.md` (official help pages, nothing tested, vendor policy is not conformance).
- **Baseline:** [~] Contract and compliance tests exist. Matrix is [ ].
- **Arabic and RTL:** Run the matrix with an Arabic page and the Arabic voice available on each platform. `unknown` whether each pair reads Arabic well.

### A11-006 PWA, offline shell and install behavior

- **Parent / sub-features:** A11-000 platform.
- **What it does:** The web app installs as a PWA, opens offline to a usable shell, and shows clear status when features need the network.
- **Rules and edge cases:**
  1. The manifest has name, icons, display standalone and the correct `lang` and `dir`.
  2. The offline page lists what works offline.
  3. The service worker never caches authenticated API responses without a rule.
  4. Updates are applied on next launch with a visible notice.
  5. The app is fully usable at 200 percent zoom and in landscape on a phone.
- **Data:** None.
- **API and events:** Service worker events.
- **UI:** Install prompt, offline banner.
- **Repo placement:** `apps/web/public/manifest.webmanifest` (`display: standalone` verified), `apps/web/public/sw.js`, `apps/web/public/offline.html`, `apps/web/src/platform/pwa.ts` (all existing).
- **Dependencies:** I18N-002, area 12 offline.
- **Acceptance:**
  - [x] Manifest has name, icons and standalone display.
  - [ ] The manifest carries `lang` and `dir` from the locale (not present today, `[unverified]` full file).
  - [ ] Offline page opens with the network off.
  - [ ] An authenticated API response is not served from cache after sign-out.
- **Test plan:** e2e with the network disabled; Lighthouse PWA audit for reference only.
- **Sources:** Anki mobile offline study and Logseq iOS floor from `../research/gap7-platform-accessibility-performance.md` (official help pages, nothing tested, vendor policy is not conformance) are comparisons only.
- **Baseline:** [~] manifest, sw and offline page exist. Locale fields and cache rules unverified.
- **Arabic and RTL:** Manifest `lang` and `dir` follow the locale. The offline page is bilingual.

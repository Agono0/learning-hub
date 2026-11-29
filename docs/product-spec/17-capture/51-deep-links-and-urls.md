# 17.51 Deep links and capture URLs

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover links that open the app to a capture or item. Core capture is 17.1 to 17.16.

### DLK-001 Link scheme and routes
- **Parent / sub-features:** DLK-000 deep links. Children DLK-002 to DLK-008.
- **What it does:** A small scheme maps links to capture, item and inbox screens.
- **Rules and edge cases:**
  1. Names are proposals.
  2. Routes table.
  3. Unknown routes open home.
  4. Version in scheme.
  5. No secrets in links.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/routes.ts` (new), tests `packages/core/tests/routes.test.ts` (new)
- **Dependencies:** DSK-004
- **Acceptance:**
  - [ ] Unknown route opens home.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-002 Open item by link
- **Parent / sub-features:** DLK-001.
- **What it does:** A link to an item opens it if the user has access.
- **Rules and edge cases:**
  1. Access checked.
  2. Not found message.
  3. Signed out flow returns after sign in.
  4. Offline message.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/open.ts` (new), tests `packages/core/tests/open.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] Return after sign in.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-003 Create capture by link
- **Parent / sub-features:** DLK-001.
- **What it does:** A link can prefill the composer but never saves by itself.
- **Rules and edge cases:**
  1. Prefill text and tags.
  2. User confirms.
  3. Length cap.
  4. Source set to link.
  5. Sanitize text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/create.ts` (new), tests `packages/core/tests/create.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] No auto save.
- **Test plan:** Security test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-004 Link safety
- **Parent / sub-features:** DLK-001.
- **What it does:** Links are validated to prevent abuse from other apps.
- **Rules and edge cases:**
  1. Allow list of routes.
  2. No file paths.
  3. No script content.
  4. Rate limit.
  5. Log blocked.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/safety.ts` (new), tests `packages/core/tests/safety.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] Blocked cases logged.
- **Test plan:** Security test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-005 Universal links on web
- **Parent / sub-features:** DLK-001.
- **What it does:** Web URLs open the app when installed and the web otherwise.
- **Rules and edge cases:**
  1. Association files.
  2. Fallback page.
  3. Test on both OS.
  4. No tracking.
  5. Documented.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/universal.ts` (new), tests `packages/core/tests/universal.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] Fallback works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-006 Copy link to item
- **Parent / sub-features:** DLK-001.
- **What it does:** Items have a copy link action with a clear scope note.
- **Rules and edge cases:**
  1. Scope says only you can open.
  2. Copy confirmation.
  3. Short form.
  4. Keyboard.
  5. Share sheet.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/copy.ts` (new), tests `packages/core/tests/copy.test.ts` (new)
- **Dependencies:** DLK-002
- **Acceptance:**
  - [ ] Scope note shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-007 Link to reader position
- **Parent / sub-features:** DLK-001.
- **What it does:** Links can target a document position by anchor.
- **Rules and edge cases:**
  1. Anchor encoded.
  2. Fallback to page.
  3. Missing doc message.
  4. Works across devices.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/anchor.ts` (new), tests `packages/core/tests/anchor.test.ts` (new)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] Anchor opens spot.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DLK-008 Link tests
- **Parent / sub-features:** DLK-001.
- **What it does:** Tests for routes, safety and fallbacks.
- **Rules and edge cases:**
  1. Route table tests.
  2. Fuzz of inputs.
  3. Fallback tests.
  4. Auth tests.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/links/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** DLK-001
- **Acceptance:**
  - [ ] Fuzz finds no crash.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

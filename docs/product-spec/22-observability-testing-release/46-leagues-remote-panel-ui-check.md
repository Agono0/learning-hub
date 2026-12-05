# 22.46 Remote leagues panel UI check

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/ui/leagues-remote-panel.spec.ts` (182 lines, fully read). The page and the panel code were not read and the browser test was not run. The API is mocked in the browser, so the test shows the client over fixture data with no remote authority, as its own header says. The file is also named in `25-platform-specific/303-ui-suite-c.md`, which is another lane. Findings: the invite code shape check asserts 32 characters of a URL safe set; the digest claim is tested by absence of the code in posted bodies only; screenshots are written with no assertion on them.

### REL-2740 Remote panel mock

- **Parent / sub-features:** REL-2674
- **What it does:** The browser test replaces the remote API with a fixed league and records every post.
- **Rules and edge cases:**
  - 1. The mock answers one route for reads and writes.
  - 2. A read returns enabled with one link to league.example and the league friends-practice, next sequence 5 and status ok.
  - 3. A post with action state returns a roster of three players, two live invites, one blocked handle and two log entries.
  - 4. A post with action sync returns an empty queue.
  - 5. Any other post returns one pending item.
  - 6. Every post body is saved so the test can look at what the page sent.
  - 7. Onboarding is dismissed through a local storage key.
  - 8. A test must say that the data is fixture data, as the header does.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:1` to `:80`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:1` to `:80`
- **Baseline:** `[x]` fixture exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2741 Panel content checks

- **Parent / sub-features:** REL-2674
- **What it does:** The test checks the panel's framing and its roster and log rows.
- **Rules and edge cases:**
  - 1. The panel shows Practice only and local activity scoring.
  - 2. One linked league row shows.
  - 3. After refresh the roster has three rows in alphabetical order Bo, Cy, Fay, though points run 18, 27, 41.
  - 4. The log has two rows and the heading shows 1 blocked.
  - 5. The newest log row says made founder.
  - 6. The panel must not contain leaderboard or competitive-ready.
  - 7. Points are in the data and the test says the list is never ranked.
  - 8. A proposal asserts the panel never shows a points column, if that is the rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:143` to `:160`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:143` to `:160`
- **Baseline:** `[x]` exists, points display `[ ]`.
- **Arabic and RTL:** Panel text is English; an Arabic run is absent.

### REL-2742 Founder action request

- **Parent / sub-features:** REL-2674
- **What it does:** The test checks a removal goes out as a queued request.
- **Rules and edge cases:**
  - 1. Typing a handle and pressing remove member sends an enqueue post.
  - 2. The post holds a mutation of type remove-member with the target usr_bo.
  - 3. The page shows Done. after the reply.
  - 4. A sync follows the enqueue, an inference from the header comment, not asserted.
  - 5. The mock returns one pending item for the enqueue.
  - 6. The test does not check a confirmation step, a gap if one is meant.
  - 7. Only one mutation type is driven here.
  - 8. A proposal drives each of the other mutation types.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:162` to `:167`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:162` to `:167`
- **Baseline:** `[x]` exists, other mutations `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2743 New invite code privacy

- **Parent / sub-features:** REL-2674
- **What it does:** The test checks an invite code is shown once and only its digest is sent.
- **Rules and edge cases:**
  - 1. Pressing new invite shows a code.
  - 2. The code is 32 characters from letters, digits, underscore and hyphen.
  - 3. The serialized posts must not contain the code.
  - 4. The test cannot show the digest is sent, only that the code is not, a finding.
  - 5. The code stays on the device by the rule in SOC-2517.
  - 6. The shown code is not asserted to disappear on reload, a gap.
  - 7. A copy control is not tested.
  - 8. A proposal checks the code is gone after a reload and that a digest of the right length was posted.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:169` to `:173`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:169` to `:173`
- **Baseline:** `[x]` exists, digest and reload `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2744 Layout checks and screenshots

- **Parent / sub-features:** REL-2674
- **What it does:** The test repeats layout checks at three sizes and writes images.
- **Rules and edge cases:**
  - 1. The sizes are 1280 by 900, 390 by 844 and 1024 by 800 with reduced motion.
  - 2. No horizontal scroll beyond one pixel.
  - 3. Each button and input in the panel is scrolled into view and must be the top element at its center, and offscreen centers are skipped.
  - 4. The last control on the page must end above the bottom navigation and take a click at its center.
  - 5. Three images are written per size, bottom, panel and page, to the screenshots folder.
  - 6. No assertion reads the images, so a person must review them, a finding.
  - 7. The occlusion check skips controls whose center is outside the window, so a covered control that is partly off screen can pass, a finding.
  - 8. A proposal adds a right to left run at all three sizes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:82` to `:131` and `:175` to `:181`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/leagues-remote-panel.spec.ts`:`:82` to `:131` and `:175` to `:181`
- **Baseline:** `[x]` exists, right to left `[ ]`, image review `[ ]`.
- **Arabic and RTL:** No right to left run exists; an Arabic run must repeat all three sizes.

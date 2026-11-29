# 17.52 Capture limits and boundaries

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover size, rate and type limits so capture stays reliable. Core capture is 17.1 to 17.16.

### BDY-001 Limits table
- **Parent / sub-features:** BDY-000 limits. Children BDY-002 to BDY-008.
- **What it does:** One table lists size, count and rate limits for every capture type.
- **Rules and edge cases:**
  1. Text, image, audio, video, file, web.
  2. Values are proposals.
  3. Shown in the UI before failure.
  4. Same on all clients.
  5. Changes versioned.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/table.ts` (new), tests `packages/core/tests/table.test.ts` (new)
- **Dependencies:** FDV-001
- **Acceptance:**
  - [ ] Every type has limits.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-002 Large file handling
- **Parent / sub-features:** BDY-001.
- **What it does:** Files over the cap are refused early with the size and the cap.
- **Rules and edge cases:**
  1. Check before upload.
  2. Suggest compress or link.
  3. No silent truncation.
  4. Cap per plan not used, no paid tiers.
  5. Message text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/large.ts` (new), tests `packages/core/tests/large.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Early refusal works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-003 Rate limits and bursts
- **Parent / sub-features:** BDY-001.
- **What it does:** Bursts of captures are queued locally and sent at a safe rate.
- **Rules and edge cases:**
  1. Local queue.
  2. Backoff.
  3. Server limit message.
  4. Progress.
  5. Test with 500 items.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/rate.ts` (new), tests `packages/core/tests/rate.test.ts` (new)
- **Dependencies:** OFL-003
- **Acceptance:**
  - [ ] Queue handles 500.
- **Test plan:** Load test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-004 Unsupported types
- **Parent / sub-features:** BDY-001.
- **What it does:** Unsupported types are kept as raw files with a note when safe.
- **Rules and edge cases:**
  1. Safe list.
  2. Executable types refused.
  3. Note explains.
  4. Open with system option.
  5. Test list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/types.ts` (new), tests `packages/core/tests/types.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Executables refused.
- **Test plan:** Security test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-005 Text length limits
- **Parent / sub-features:** BDY-001.
- **What it does:** Long text is accepted up to a cap and split with notice if over.
- **Rules and edge cases:**
  1. Cap 200,000 characters (proposal).
  2. Split by paragraphs.
  3. Notice.
  4. Undo.
  5. Search works across parts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/text.ts` (new), tests `packages/core/tests/text.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Split keeps order.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-006 Quota awareness on device
- **Parent / sub-features:** BDY-001.
- **What it does:** Storage nearly full states are detected and explained.
- **Rules and edge cases:**
  1. Check before large capture.
  2. Message.
  3. Link to cleanup.
  4. Do not corrupt.
  5. Test with low space.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/quota.ts` (new), tests `packages/core/tests/quota.test.ts` (new)
- **Dependencies:** OFL-002
- **Acceptance:**
  - [ ] No corruption on low space.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-007 Server side validation
- **Parent / sub-features:** BDY-001.
- **What it does:** The server rechecks every limit and type.
- **Rules and edge cases:**
  1. Never trusts client.
  2. Same table.
  3. Errors are specific.
  4. Logged without content.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/server.ts` (new), tests `packages/core/tests/server.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Server rejects bad input.
- **Test plan:** API test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-008 Limits tests
- **Parent / sub-features:** BDY-001.
- **What it does:** Tests at, below and above each limit.
- **Rules and edge cases:**
  1. Boundary tests.
  2. All types.
  3. Client and server.
  4. Messages.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Boundaries covered.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

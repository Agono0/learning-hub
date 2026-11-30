# 17.36 Offline web archive

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover offline copies of pages, link checks, storage, reader, feed archives, citation, integrity and tests. Core capture is 17.1 to 17.16.

### WBA-001 Offline copy of a web page

- **Parent / sub-features:** WBA-000 web archive. Children WBA-002 to WBA-008.
- **What it does:** A captured page can keep an offline copy of its text and images, stored as a single file on the device.
- **Rules and edge cases:**
  1. Opt in per capture or per source.
  2. Scripts are not saved.
  3. Size cap per page 5 MB (proposal).
  4. The original link is kept.
  5. Copy renders in the reader.
  6. Copyright is the user's responsibility, noted in help.
- **Data:** archive file.
- **API and events:** event `capture.archived`.
- **UI:** an offline copy toggle.
- **Repo placement:** `packages/core/src/capture/archive-page.ts` (new), tests `packages/core/tests/archive-page.test.ts` (new)
- **Dependencies:** TXD-001, CAP-005
- **Acceptance:**
  - [ ] Opt in.
  - [ ] No scripts.
  - [ ] Size cap.
  - [ ] Original link.
- **Test plan:** fixture pages.
- **Sources:** legal wording not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WBA-002 Link rot checks

- **Parent / sub-features:** WBA-001.
- **What it does:** On request, saved links are checked and dead ones are marked, with the offline copy as backup.
- **Rules and edge cases:**
  1. Check only on user action.
  2. Batches limited to 50 per run.
  3. No tracking of the user in requests.
  4. Dead links get a mark and the copy opens.
  5. Redirect targets are shown, not followed silently.
  6. Respect robots and rate limits.
- **Data:** link status.
- **API and events:** none.
- **UI:** a check action.
- **Repo placement:** `packages/core/src/capture/link-check.ts` (new), tests `packages/core/tests/link-check.test.ts` (new)
- **Dependencies:** WBA-001
- **Acceptance:**
  - [ ] User triggered.
  - [ ] Batch limits.
  - [ ] Marks.
  - [ ] Redirects shown.
- **Test plan:** unit.
- **Sources:** external site rules not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WBA-003 Archive storage management

- **Parent / sub-features:** WBA-001.
- **What it does:** Archived pages count in usage and can be removed in bulk.
- **Rules and edge cases:**
  1. Usage per type shows pages.
  2. Largest first list.
  3. Bulk delete confirm.
  4. Auto remove old copies option.
  5. Pinned items kept.
  6. Offline cache is separate.
- **Data:** computed.
- **API and events:** none.
- **UI:** a usage list.
- **Repo placement:** `packages/core/src/capture/archive-usage.ts` (new), tests `packages/core/tests/archive-usage.test.ts` (new)
- **Dependencies:** CHR-003
- **Acceptance:**
  - [ ] Usage shown.
  - [ ] Bulk delete.
  - [ ] Pinned kept.
  - [ ] Auto option.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WBA-004 Reader view for archived pages

- **Parent / sub-features:** WBA-001.
- **What it does:** Archived pages open in the reader with annotations that survive.
- **Rules and edge cases:**
  1. Anchors use the stored copy.
  2. Annotations persist if the live page changes.
  3. A link to the live page exists.
  4. Font and display options apply.
  5. Print works.
  6. Offline.
- **Data:** anchors.
- **API and events:** none.
- **UI:** a reader.
- **Repo placement:** `packages/core/src/capture/archive-reader.ts` (new), tests `packages/core/tests/archive-reader.test.ts` (new)
- **Dependencies:** RDG-001, ANN-001
- **Acceptance:**
  - [ ] Annotations survive.
  - [ ] Live link.
  - [ ] Options.
  - [ ] Offline.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WBA-005 Archive of feeds items

- **Parent / sub-features:** WBA-001.
- **What it does:** Saved feed items can keep an offline copy by rule.
- **Rules and edge cases:**
  1. Rule per feed.
  2. Size caps.
  3. Text first, images optional.
  4. Oldest copies drop first.
  5. Saved items are exempt.
  6. Data saver respected.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a feed setting.
- **Repo placement:** `packages/core/src/capture/feed-archive.ts` (new), tests `packages/core/tests/feed-archive.test.ts` (new)
- **Dependencies:** FDV-001, ONM-005
- **Acceptance:**
  - [ ] Per feed.
  - [ ] Caps.
  - [ ] Exempt saved.
  - [ ] Data saver.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WBA-006 Citation of archived pages

- **Parent / sub-features:** WBA-001.
- **What it does:** Archived pages cite the capture date as well as the page date.
- **Rules and edge cases:**
  1. Both dates stored.
  2. Citation includes accessed date.
  3. Format notes approximate.
  4. Date in locale.
  5. Editable.
  6. Export includes.
- **Data:** fields.
- **API and events:** none.
- **UI:** a citation line.
- **Repo placement:** `packages/core/src/capture/archive-cite.ts` (new), tests `packages/core/tests/archive-cite.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Both dates.
  - [ ] Accessed date.
  - [ ] Editable.
  - [ ] Export.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WBA-007 Archive integrity and size

- **Parent / sub-features:** WBA-001.
- **What it does:** Archives store a hash so changes or corruption are detected.
- **Rules and edge cases:**
  1. Hash at save.
  2. Verify on open.
  3. Corruption shows a message and the link.
  4. No repair promises.
  5. Hash list exportable.
  6. Cheap algorithm choice open.
- **Data:** hash.
- **API and events:** none.
- **UI:** a notice.
- **Repo placement:** `packages/core/src/capture/archive-hash.ts` (new), tests `packages/core/tests/archive-hash.test.ts` (new)
- **Dependencies:** WBA-001
- **Acceptance:**
  - [ ] Hash saved.
  - [ ] Verify.
  - [ ] Message.
  - [ ] Export.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WBA-008 Archive tests

- **Parent / sub-features:** WBA-001.
- **What it does:** Tests cover pages with scripts, large images and broken markup.
- **Rules and edge cases:**
  1. 20 fixtures.
  2. Checks: no scripts, size cap, text kept.
  3. Broken markup handled.
  4. Results counted.
  5. Real runs only.
  6. Stored fixtures are our own.
- **Data:** fixtures.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/archive-tests.ts` (new), tests `packages/core/tests/archive-tests.test.ts` (new)
- **Dependencies:** WBA-001
- **Acceptance:**
  - [ ] 20 fixtures.
  - [ ] Checks.
  - [ ] Results counted.
  - [ ] Own fixtures.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

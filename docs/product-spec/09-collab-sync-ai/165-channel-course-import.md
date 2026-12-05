# 09.165 Channel course import

**Status:** reachable - `packages/core/src/share-channels/import.ts` exists and the import graph reaches it; `packages/db/tests/share-channel-import.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/repos/share-channel-import.ts and packages/core/src/share-channels/import.ts in full. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1680 Course import refusals

- **Parent / sub-features:** parent COL-1670, children COL-1680.1 to COL-1680.2
- **What it does:** States when the course import returns ok false.
- **Rules and edge cases:**
  1. No subscription: no local subscription for this channel.
  2. A content type other than course: channel is a TYPE, not a course.
  3. No lesson parses: no importable lesson items, with the issues list.
  4. The checks run in that order.
  5. The course spec is checked against the course schema before it is used; a failure returns that issue and no spec.
  6. A test asserts the texts.
- **Data:** none.
- **API and events:** importChannelCourse.
- **UI:** error text.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** COL-1670
- **Acceptance:**
  - [ ] Three refusals.
  - [ ] Schema check.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] importChannelCourse and channelItemsToCourseSpec do this.
- **Arabic and RTL:** None.

### COL-1681 Course shape

- **Parent / sub-features:** parent COL-1680, children COL-1681.1 to COL-1681.2
- **What it does:** States the course made from items.
- **Rules and edge cases:**
  1. The course has one module named after the channel and one lesson per item, in roster order.
  2. The course slug is channel- and the channel id, shortened to 60 characters.
  3. The track is Shared channels.
  4. The course carries the publisher handle as author and the seen version as its version text.
  5. When the manifest has no description the course says Imported from shared channel, the id and the handle.
  6. A test asserts the slug and the default description.
- **Data:** course spec.
- **API and events:** channelItemsToCourseSpec.
- **UI:** spec.
- **Repo placement:** `packages/core/src/share-channels/import.ts`
- **Dependencies:** COL-1680
- **Acceptance:**
  - [ ] One module.
  - [ ] Default text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] import.ts builds this candidate.
- **Arabic and RTL:** Default text is English.

### COL-1682 Lesson fields

- **Parent / sub-features:** parent COL-1680, children COL-1682.1 to COL-1682.2
- **What it does:** States how an item becomes a lesson.
- **Rules and edge cases:**
  1. The lesson title is the item title.
  2. The objective is the first objective, or Understand and the title.
  3. The summary lists the objectives joined by semicolons, or is the title.
  4. The estimate is kept when given.
  5. The body becomes one theory block headed by the title.
  6. A test asserts the objective fallback.
- **Data:** lessons.
- **API and events:** channelItemsToCourseSpec.
- **UI:** lesson.
- **Repo placement:** `packages/core/src/share-channels/import.ts`
- **Dependencies:** COL-1680
- **Acceptance:**
  - [ ] Fallback objective.
  - [ ] One theory block.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] import.ts maps these fields.
- **Arabic and RTL:** None.

### COL-1683 Lesson slugs

- **Parent / sub-features:** parent COL-1680, children COL-1683.1 to COL-1683.2
- **What it does:** States how slugs stay unique.
- **Rules and edge cases:**
  1. The slug is the item key made into a slug, up to 50 characters.
  2. An empty slug becomes lesson- and the position.
  3. A repeated slug gets a dash and a number from 2.
  4. Re-import matches lessons by this slug.
  5. A renamed item key therefore makes a new lesson.
  6. A test asserts the suffix on a duplicate.
- **Data:** slugs.
- **API and events:** channelItemsToCourseSpec.
- **UI:** slug.
- **Repo placement:** `packages/core/src/share-channels/import.ts`
- **Dependencies:** COL-1680
- **Acceptance:**
  - [ ] Unique.
  - [ ] Key based.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the usedSlugs loop does this.
- **Arabic and RTL:** Slugs of Arabic keys rely on the slug helper (not read).

### COL-1684 Manifest view for an import

- **Parent / sub-features:** parent COL-1680, children COL-1684.1 to COL-1684.2
- **What it does:** States where title and version come from.
- **Rules and edge cases:**
  1. The import does not read the manifest; it uses the stored roster row.
  2. The title is the row title or Channel and the id.
  3. The author is the row handle or unknown.
  4. The version is the seen version, else the local version, else 1.
  5. The description is always empty, so the default text is used.
  6. A test asserts the fallbacks.
- **Data:** roster row.
- **API and events:** manifestViewOf.
- **UI:** view.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** COL-1680
- **Acceptance:**
  - [ ] From roster row.
  - [ ] Empty description.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] manifestViewOf does this.
- **Arabic and RTL:** None.

### COL-1685 Course re-import

- **Parent / sub-features:** parent COL-1680, children COL-1685.1 to COL-1685.2
- **What it does:** States the re-import promise.
- **Rules and edge cases:**
  1. A re-import goes through the curriculum import with the same slug.
  2. The comment says lesson completion state is kept.
  3. The curriculum import code was not read here.
  4. The result carries the report and the course slug.
  5. Issues from skipped items are returned with ok true.
  6. A test asserts that a skipped item is in issues while ok is true.
- **Data:** course.
- **API and events:** importCurriculum.
- **UI:** report.
- **Repo placement:** `packages/db/src/repos/share-channel-import.ts`
- **Dependencies:** COL-1680
- **Acceptance:**
  - [ ] Same slug.
  - [ ] Issues with ok.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the call is read; importCurriculum was not.
- **Arabic and RTL:** None.

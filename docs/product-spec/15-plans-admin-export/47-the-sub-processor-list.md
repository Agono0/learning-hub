# 15.47 The sub-processor list

**Status:** reachable - `packages/core/src/compliance/sub-processors.ts` exists and the import graph reaches it; `packages/core/tests/compliance-sub-processors.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a compliance document that must be true at all times: the list of third parties that process the workspace's data, where an owner can read it, and how changes are announced. The DPA is `27-data-processing-agreement.md` (DPA-001); data residency is `25-data-residency.md`; support access is `13-support-actions-catalogue.md` (SUP-001).

Read in the tree before writing:

- DPA-001 owns the agreement itself; the sub-processor list is the living appendix the DPA references, and this file states that relationship, not the agreement's terms.
- The list is a platform document, authored by the platform, rendered in the product; its truth is a platform obligation, and SUB-002's change rules are written as commitments the platform keeps.
- Residency (25's file) constrains where covered data sits; the list names locations, and the two must never disagree, per SUB-001 rule 4.

### SUB-001 The list names every sub-processor, what they touch and where, readable in the product

- **Parent / sub-features:** root of 15.47. Children SUB-002 (changes and notice), SUB-003 (the list's own integrity).
- **What it does:** A compliance page in the product (and linked from the DPA) lists each sub-processor: name, purpose, the categories of data involved, and the processing location.
- **Rules and edge cases:**
  - 1. Each entry carries four facts: the name, the purpose in plain words, the data categories it touches, and the processing location, because a name alone answers nothing an auditor asks.
  - 2. The list is dated, and the page says when it was last updated, because a list without a date cannot be relied on either way.
  - 3. The page is readable by any workspace member, not only owners, because the people whose data is processed include everyone in the workspace.
  - 4. Locations stated here must agree with the residency commitments (25's file); a conflict between the two is a stated incident class, not a copy-editing issue.
  - 5. The DPA references this list as its living appendix, and the reference is a link, so the agreement and the list can never drift into two versions of the truth.
  - 6. A test renders the page and asserts the four facts per entry and the date.
  - 7. A test asserts member-level readability.
- **Data:** the list content (platform-authored, versioned with the page; `new` storage), migration number placeholder.
- **API and events:** part of the compliance routes. No new events.
- **UI:** the sub-processors page.
- **Repo placement:** core `packages/core/src/compliance/sub-processors.ts` (`new`), page (`new`), tests (`new`).
- **Dependencies:** DPA-001.
- **Acceptance:**
  - [ ] Four facts per entry.
  - [ ] A dated list with its update date shown.
  - [ ] Readable by every member.
  - [ ] Locations agree with residency, conflicts are incidents.
  - [ ] The DPA links it as the living appendix.
- **Test plan:** a content test; an access test.
- **Sources:** our design.
- **Baseline:** `[ ]` no list exists.
- **Arabic and RTL:** The page is translated; company names keep their script.

### SUB-002 A change to the list is announced before it takes effect, like a DPA change

- **Parent / sub-features:** SUB-001. Children SUB-002.1 (the notice), SUB-002.2 (the objection path).
- **What it does:** Adding or changing a sub-processor follows the DPA's own notice discipline: owners are told a stated number of days before the change takes effect, with the change summarized in plain words.
- **Rules and edge cases:**
  - 1. The notice goes to workspace owners by email and in the app, a stated number of days ahead, per the DPA-003 announcement discipline, because a sub-processor change is a DPA-relevant change by definition.
  - 2. The notice names what changed: added, removed or amended, with the entry's four facts, in plain words next to the full updated list, matching DPA-003's summarize-beside-full-text rule.
  - 3. The objection path the DPA gives for such changes is named in the notice with its contact route, because a notice without a remedy is a press release.
  - 4. Removals are announced too, after they take effect, because knowing who no longer holds data matters as much as knowing who does.
  - 5. The history of changes is kept with the list, dated, so an owner can answer "who held our data last March" from the page itself.
  - 6. A test publishes a change and asserts the notice's timing, content and objection path.
  - 7. A test asserts the history keeps each change with its date.
- **Data:** the list versions and change records (`new`), migration number placeholder.
- **API and events:** part of the compliance routes. Events `subprocessors.changed` with the change kind.
- **UI:** the notice and the change history.
- **Repo placement:** core `packages/core/src/compliance/sub-processors.ts` (`new`), tests (`new`).
- **Dependencies:** SUB-001, DPA-003.
- **Acceptance:**
  - [ ] Advance notice to owners, both channels.
  - [ ] Plain-words summary beside the full list.
  - [ ] The objection path is named.
  - [ ] Removals are announced after the fact.
  - [ ] A dated change history on the page.
- **Test plan:** a notice test; a history test.
- **Sources:** our design; the notice discipline follows DPA-003.
- **Baseline:** `[ ]` no change flow exists.
- **Arabic and RTL:** The notice is translated; the four facts keep their proper nouns.

### SUB-003 The list in the product and the list anywhere else are one source, and drift is a bug with an alarm

- **Parent / sub-features:** SUB-001. Children SUB-003.1 (one source), SUB-003.2 (the download).
- **What it does:** The in-product list, the DPA's appendix link and any published copy all render from one versioned source; the owner can download the current list as a document for their own records.
- **Rules and edge cases:**
  - 1. There is exactly one source of the list; every rendering reads it, because a compliance page that can disagree with itself is worse than none.
  - 2. Each version carries its date and a diff summary against the previous one, so the history is readable without a line-by-line comparison.
  - 3. The download is the current version as a dated document (PDF or a plain format per the files rules), because an owner's own compliance file needs the list as it stood on a day.
  - 4. A download is a snapshot: it says it was current as of its date, and the page is stated as the living reference, because a downloaded list ages and the page does not pretend otherwise.
  - 5. No part of the list feeds analytics or marketing surfaces; it is a compliance document and reads like one.
  - 6. A test asserts all renderings show the same version.
  - 7. A test downloads and asserts the as-of date and the living-reference note.
- **Data:** the versions (SUB-001).
- **API and events:** part of the compliance routes. No new events.
- **UI:** the download action and the version notes.
- **Repo placement:** core `packages/core/src/compliance/sub-processors.ts` (`new`), tests (`new`).
- **Dependencies:** SUB-001, SUB-002.
- **Acceptance:**
  - [ ] One versioned source behind every rendering.
  - [ ] Per-version diff summaries.
  - [ ] A dated download.
  - [ ] The snapshot's as-of note and the living reference, stated.
  - [ ] No analytics or marketing use.
- **Test plan:** a consistency test; a download test.
- **Sources:** our design.
- **Baseline:** `[ ]` no versioned list exists.
- **Arabic and RTL:** The notes are translated.

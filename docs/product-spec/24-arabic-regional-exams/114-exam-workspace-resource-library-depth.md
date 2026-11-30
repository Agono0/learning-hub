# 24.114 Exam workspace resource library depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-792+). Anchors: workspace ARE-540, content authoring ARE-216, sharing ARE-540, stats ARE-585.

### ARE-792 Resource library scope

- **Parent / sub-features:** ARE-540.
- **What it does:** each exam workspace has a resource library: shared files and links the teachers publish for learners, separate from exam content itself.
- **Rules and edge cases:**
  1. The library holds teacher-published items: files, links and short text notes; it never contains exam questions, stated.
  2. Items organize into teacher-named folders; the default view lists recent items.
  3. Learners read and download; only editors publish, enforced by role.
  4. The library is per workspace; items never leak across workspaces, enforced.
  5. The library's purpose line states it supports the workspace's exams and is not a general file drive.
- **Data:** Resource item rows per workspace.
- **API and events:** Workspace routes.
- **UI:** Library view.
- **Repo placement:** Workspace home.
- **Dependencies:** ARE-540.
- **Acceptance:**
  - [ ] Role gating (unit test).
  - [ ] Workspace isolation (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Library labels localize; RTL layout correct.

### ARE-793 Publishing and metadata honesty

- **Parent / sub-features:** Parent: ARE-792.
- **What it does:** publishing an item records its title, description and publisher; items show their publish date and never claim endorsements.
- **Rules and edge cases:**
  1. Each item records title, optional description, publisher and publish time; all display on the item, tested.
  2. Edits show an updated time beside the original publish time.
  3. External link items display their domain plainly; no link shorteners, enforced.
  4. Item descriptions never carry claims about regional curricula unless sourced or marked [unverified], per the regional-facts rule.
  5. Removing an item records who removed it in the workspace log, documented.
- **Data:** Item metadata rows.
- **API and events:** Workspace routes.
- **UI:** Item detail.
- **Repo placement:** Workspace home.
- **Dependencies:** ARE-020, ARE-792.
- **Acceptance:**
  - [ ] Metadata display (UI test).
  - [ ] Domain display (UI test).
- **Test plan:** UI.
- **Sources:** Our design; regional facts marked [unverified] where unsourced.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Metadata labels localize; dates follow locale formats.

### ARE-794 File constraints and safety

- **Parent / sub-features:** Parent: ARE-792.
- **What it does:** uploaded files follow a documented set of type and size constraints; the library scans and labels files it cannot preview.
- **Rules and edge cases:**
  1. Allowed types and the size cap list in help; rejected uploads explain the exact reason, tested.
  2. Files preview in-app where the platform supports it; other formats download with a clear label, tested.
  3. Executable and script types reject outright, enforced.
  4. The library displays file sizes honestly, including in lists.
  5. Storage counts toward the workspace's storage display, documented.
- **Data:** File blobs; item rows.
- **API and events:** Workspace routes.
- **UI:** Upload flow; preview.
- **Repo placement:** Workspace home.
- **Dependencies:** ARE-792, MED-001.
- **Acceptance:**
  - [ ] Type rejection (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Constraint messages localize.

### ARE-795 Linking resources to exams

- **Parent / sub-features:** Parent: ARE-792.
- **What it does:** a teacher can link library items from an exam's info screen as preparation material; links are references, never copies.
- **Rules and edge cases:**
  1. An exam's info screen lists linked items under a preparation heading (ARE-419 info rules).
  2. Links reference the library item; editing the item updates what every linked exam shows, stated.
  3. Removing a library item marks its exam links as unavailable with the item's title kept for context, tested.
  4. Linked items show on the info screen only where the learner has library access, enforced.
  5. The info screen never embeds file contents inline; it links, documented.
- **Data:** Link rows between exams and items.
- **API and events:** Workspace routes.
- **UI:** Exam info screen.
- **Repo placement:** Exam info; workspace home.
- **Dependencies:** ARE-419, ARE-792.
- **Acceptance:**
  - [ ] Reference semantics (unit test).
  - [ ] Unavailable marking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preparation heading localizes; links render RTL-correct.

### ARE-796 Learner download and offline behavior

- **Parent / sub-features:** Parent: ARE-792.
- **What it does:** learners can download items for offline reading; downloads follow the offline rules and label their origin.
- **Rules and edge cases:**
  1. Downloaded items appear in the learner's offline area with the workspace named as origin, tested.
  2. Downloads count against the device's offline storage display, documented.
  3. Removing an item from the library does not delete a learner's existing download; the download marks as no-longer-published, stated.
  4. Sync refreshes item metadata on reconnect (SYN rules).
  5. The behaviors list in the library help article.
- **Data:** Offline item rows.
- **API and events:** Workspace routes; sync.
- **UI:** Offline area.
- **Repo placement:** Offline area; workspace home.
- **Dependencies:** ARE-792, OFF-001, SYN-001.
- **Acceptance:**
  - [ ] Origin labeling (UI test).
  - [ ] Unpublished marking (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Offline labels localize.

### ARE-797 Library usage visibility

- **Parent / sub-features:** Parent: ARE-792.
- **What it does:** teachers see per-item view and download counts; learner-level reading behavior is never tracked or shown.
- **Rules and edge cases:**
  1. Items show aggregate view and download counts to editors only, tested.
  2. No per-learner reading rows exist; the docs state this plainly as a privacy stance.
  3. Counts display with a note that they are approximate aggregates.
  4. Learners never see counts, tested.
  5. Counts compute from access events and prune with the workspace's data-retention rules, documented.
- **Data:** Aggregate count rows.
- **API and events:** Workspace routes.
- **UI:** Item detail (editor view).
- **Repo placement:** Workspace home.
- **Dependencies:** ARE-585, ARE-792.
- **Acceptance:**
  - [ ] Aggregate-only (code review check).
  - [ ] Learner view exclusion (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Count labels localize with plural rules.

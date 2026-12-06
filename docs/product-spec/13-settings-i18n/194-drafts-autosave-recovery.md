# 13.194 Drafts autosave and recovery display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DFN-001, DFN-002, DFN-003, DFN-004, DFN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DFN block: how editors autosave drafts, how draft state shows, and how recovery after a crash or interruption presents to the learner. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DFN-001 Autosave contract

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Drafts.
- **What it does:** editors autosave continuously; the cadence and trigger set are documented and identical across note, card and record editors.
- **Rules and edge cases:**
  1. Autosave triggers on pause in typing, on field change and on leaving the editor; the set lists in help.
  2. The cadence target: no more than a few seconds of typing ever at risk, stated as the contract.
  3. Autosave writes locally first; sync follows the normal sync rules (SYN), never a special path, documented.
  4. Editors show a saved state line that updates honestly, including a saving state, tested.
  5. Autosave never overwrites a newer version from another device; conflict rules apply (SYN rules), tested.
- **Data:** Draft rows (local first).
- **API and events:** Local persistence; sync.
- **UI:** Saved state line.
- **Repo placement:** All editors.
- **Dependencies:** EDT-001, SYN-001.
- **Acceptance:**
  - [ ] Trigger set (unit tests).
  - [ ] Conflict handling (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State line localizes.

### DFN-002 Draft state visibility

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Drafts.
- **What it does:** lists and editors show when content is an unsent or unpublished draft; draft state is visible but never noisy.
- **Rules and edge cases:**
  1. Items with unpublished changes show a draft badge in lists; the badge clears on publish or save, tested.
  2. The badge text localizes and uses the theme's informational color, not an alarm color (THM rules).
  3. The editor's saved state line distinguishes saved-locally from synced where sync is on (DFN-001), tested.
  4. Draft state never shows on shared or exported views, enforced.
  5. The docs define draft precisely: content saved locally but not yet committed to its destination.
- **Data:** Draft flags on rows.
- **API and events:** Local persistence.
- **UI:** Draft badge.
- **Repo placement:** Lists; editors.
- **Dependencies:** DFN-001, THM-001.
- **Acceptance:**
  - [ ] Badge lifecycle (UI test).
  - [ ] Export exclusion (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Badge text localizes.

### DFN-003 Crash and interruption recovery

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Drafts.
- **What it does:** after a crash or forced stop, reopening the editor offers the recovered draft with its timestamp; recovery never auto-overwrites.
- **Rules and edge cases:**
  1. Reopening shows the recovered draft beside the last committed version with clear labels and times, tested.
  2. The learner chooses: keep the recovered draft, or discard it; no silent overwrite, enforced.
  3. Recovery covers process death, device restart and app update interruptions, tested per platform.
  4. The recovery prompt appears once; the choice sticks, documented.
  5. Recovered drafts older than a documented age still offer, with their age stated, never auto-deleted.
- **Data:** Recovery snapshots.
- **API and events:** Local persistence.
- **UI:** Recovery prompt.
- **Repo placement:** All editors.
- **Dependencies:** DFN-001.
- **Acceptance:**
  - [ ] Recovery offer (UI tests).
  - [ ] No auto-overwrite (unit test).
- **Test plan:** UI; unit.
- **Sources:** Platform lifecycle knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Recovery labels localize; timestamps follow locale formats.

### DFN-004 Draft storage and cleanup

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Drafts.
- **What it does:** drafts count in storage displays honestly and clear with data-clearing rules; abandoned editor sessions do not accumulate hidden data.
- **Rules and edge cases:**
  1. Draft storage shows within the app's storage surface (SPC rules), tested.
  2. Closing an editor on an empty new item deletes the empty draft immediately, tested.
  3. Drafts of deleted items delete with the item, enforced.
  4. Data-clearing actions remove drafts with their category (RCL rules), documented.
  5. The storage surface explains what drafts are in one line.
- **Data:** Draft rows.
- **API and events:** Local persistence.
- **UI:** Storage surface.
- **Repo placement:** Settings storage; editors.
- **Dependencies:** DFN-001, RCL-002, SPC-001.
- **Acceptance:**
  - [ ] Storage accounting (unit test).
  - [ ] Cascade deletes (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Storage labels localize.

### DFN-005 Drafts across devices

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Drafts.
- **What it does:** committed drafts sync; an in-progress editing session stays on its device until a save point, and the docs say why.
- **Rules and edge cases:**
  1. Autosaved content syncs at save points (pause, leave editor), not keystroke-by-keystroke, documented.
  2. Opening the same item on two devices shows the sync-conflict flow when edits collide (SYN rules), tested.
  3. The editor shows when the open item is being edited elsewhere, where the platform supports the signal, documented.
  4. Recovery snapshots (DFN-003) never sync; they are device-local, enforced.
  5. The docs state the model plainly: sync carries saved drafts, not live typing.
- **Data:** Synced draft rows; local snapshots.
- **API and events:** Sync.
- **UI:** Editor surfaces.
- **Repo placement:** All editors.
- **Dependencies:** DFN-001, DFN-003, SYN-001.
- **Acceptance:**
  - [ ] Save-point sync (integration test).
  - [ ] Snapshot locality (code review check).
- **Test plan:** Integration; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior beyond strings.

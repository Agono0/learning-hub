# 14.109 Two editors on one form

Header: repo read at branch head `33f48ef7` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens when two people, or two tabs of one person, edit the same form at once: who wins, what the loser sees, and why nothing merges silently. The builder and its autosave are `02-form-builder-and-fields.md` (FFM-001, FFM-009's family); live-form edits and their answer-preserving rules are `105-editing-a-live-form.md` (LFE-001).

Read in the tree before writing:

- `02-form-builder-and-fields.md` (FFM-009's family) for the editing session and autosave

### TEO-001 The form definition carries a revision, a stale save is refused, and the refusal offers the current state

- **Parent / sub-features:** FFM-001. Children TEO-001.1 (the revision), TEO-001.2 (the refusal).
- **What it does:** Every save of the form definition checks the revision it started from; a save against an older revision is refused with a surface that shows what changed since and lets the editor re-apply their work on top.
- **Rules and edge cases:**
  - 1. The form definition is one document with one revision counter, bumped per save, because per-field merging of a form's structure (branches, visibility, scoring) is a correctness swamp no merge function survives.
  - 2. The refusal names the other editor when they are a different member and says "another tab" when it is the same person, because the fix differs: a message to a colleague, or just closing a tab.
  - 3. The refused editor sees their own unsaved changes listed beside the current state, field by field, and can copy each onto the new revision, because losing an hour of edits to a dialog that says only "reload" is how people learn to fear the tool.
  - 4. Autosave (FFM-009's family) follows the same rule: an autosave that hits a stale revision stops, shows the same surface, and never retries blindly, because a retry loop fighting another editor is two cursors deleting each other's work forever.
  - 5. Adding a response-never-touched setting (the form's name, its theme) follows the same revision rule; there is no fast lane, because two lanes are how silent overwrites return.
  - 6. The publish action (FRS-001's family) publishes the current revision only, and the publish sheet names it, because publishing someone else's unsaved draft state is a surprise with an audience.
  - 7. The revision is not a version history: it exists to detect staleness, and browsing old revisions is FFM-009's family's own affair.
  - 8. A test saves from two revisions concurrently and asserts exactly one succeeds and the other gets the surface.
- **Data:** `forms.revision` integer, bumped per save (`new` column, migration 097).
- **API and events:** saves carry `base_revision`; the refusal returns the current revision and the changed-field list (`new` response shape). No events.
- **UI:** the stale-revision surface with the side-by-side list.
- **Repo placement:** the check in the save route (`new` guard); the surface in `apps/web` (`new` dialog).
- **Dependencies:** FFM-001, FFM-009's family; FRS-001; LFE-001.
- **Acceptance:**
  - [ ] Exactly one of two concurrent saves wins; the loser sees what changed and keeps their work listed.
  - [ ] Autosave stops instead of fighting; publish names its revision.
- **Test plan:** the concurrent-save test; an autosave-stand-down test.
- **Sources:** our design; revision-checked saves are the ordinary honest answer to shared editing.
- **Baseline:** [ ] verify the forms table's shape before adding the counter.
- **Arabic and RTL:** the surface's labels localize; the side-by-side list mirrors.

### TEO-002 An open editor learns the form changed under it without polling the server into the ground

- **Parent / sub-features:** TEO-001.
- **What it does:** An editor with the form open sees a quiet "changed elsewhere" marker when the revision moves, so the refusal rarely surprises.
- **Rules and edge cases:**
  - 1. The marker arrives on the app's existing realtime channel if the form lane has one, else on save attempt only; no per-editor polling loop is added for this, because a banner is not worth a heartbeat army.
  - 2. The marker is informational only: the editor keeps working, and the revision rule decides at save, because blocking an open editor mid-keystroke is worse than a refusal at the end.
  - 3. The marker clears when the editor saves or reloads onto the current revision.
- **Data:** none.
- **API and events:** rides the realtime channel where one exists (`[unverified]` whether the form lane has one today).
- **UI:** the marker.
- **Repo placement:** the marker with the editor shell (`new`).
- **Dependencies:** TEO-001.
- **Acceptance:**
  - [ ] The marker informs and never blocks; absence of a channel degrades to refusal-only.
- **Test plan:** a marker render test; a no-channel fallback test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the marker's label localizes.

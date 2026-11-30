# 10.105 The card editor keeps unsaved work

Header: repo read at branch head `44457ba3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the card editor's promise that typing is never lost: a reload, a crash or a stray navigation does not take a half-written card with it. The form builder's twin rule is FFM-009.3 (`14-forms-sites-automations/02-form-builder-and-fields.md`); the two-editors conflict rule is TEO-001's family; the editor itself is `05-card-formats-and-authoring.md`'s family.

Read in the tree before writing:

- FFM-009.3 (the builder's local-storage discipline this file mirrors)

### CEU-001 An unsaved card survives a reload, and the editor says so plainly

- **Parent / sub-features:** 05's family.
- **What it does:** While a card is being written or edited, the draft is kept in local storage; returning to the editor offers the draft back with a clear choice, and nothing is restored silently over newer saved state.
- **Rules and edge cases:**
  - 1. The draft is per card (or per new-card session), keyed so two open cards never share one draft, because restoring card A's words into card B is worse than losing them.
  - 2. Returning with a draft shows a bar - "you have unsaved work from <time>" - with restore and discard; the bar names the time because a draft from three minutes ago and one from last month deserve different trust.
  - 3. A draft is never auto-applied over a card whose saved state changed since the draft was taken (another device synced an edit); the conflict surfaces as TEO-001's choice, because silent overwrite is how sync bugs become data loss.
  - 4. Saving or explicitly discarding clears the draft; a stale draft older than a stated period expires quietly, because local storage is not an archive.
  - 5. The draft holds card content only, never scheduling state, because the draft is the author's words, not the learner's history.
  - 6. A test covers restore, discard, the changed-elsewhere conflict and expiry.
- **Data:** none server-side; local storage per card key.
- **API and events:** none.
- **UI:** the unsaved-work bar with restore and discard.
- **Repo placement:** the editor (`apps/web/app/decks`, `edit`), a small draft module (`new`).
- **Dependencies:** 05's family; TEO-001's family; FFM-009.3's discipline.
- **Acceptance:**
  - [ ] A reload mid-edit loses nothing; a stale draft never overwrites newer saved state.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no editor draft exists today.
- **Arabic and RTL:** the bar localizes and mirrors; the draft keeps the card's own direction.

### CEU-002 The draft is the author's, so it never leaves the device uninvited

- **Parent / sub-features:** CEU-001.
- **What it does:** Drafts stay in local storage and are not synced as drafts; a card joins sync only when saved, matching HIS's model that what syncs is saved state.
- **Rules and edge cases:**
  - 1. The rule is deliberate: a half-written sentence synced to every device is a privacy surface with no benefit, because the author has not finished deciding what it says.
  - 2. Clearing the site's data clears drafts with everything else; the settings' data-clearing copy says drafts go too, because finding them gone later reads as a bug otherwise (15/101's family names the data kinds; drafts are added there when this lands).
  - 3. A test covers save-then-sync ordering: no draft content appears in the sync payload.
- **Data:** none.
- **API and events:** none.
- **UI:** the data-clearing copy line.
- **Repo placement:** with CEU-001.
- **Dependencies:** CEU-001; HIS's family.
- **Acceptance:**
  - [ ] Drafts are local-only; the clearing copy names them.
- **Test plan:** the payload test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.

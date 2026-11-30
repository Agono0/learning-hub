# 04.55 Moving pages between spaces

Rules for moving a page and its subtree to another space. Tree drag and drop is 04.32; space definitions are 04.29.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Moves inside one space are specified; cross space moves are not.

### PGS-650 [ ] Move preview

- **Parent / sub-features:** parent PGS-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** A move shows page count, attachment size and share changes before running.
- **Rules and edge cases:**
  1. A move shows page count, attachment size and share changes before running.
  2. Maximum 1000 pages per move.
  3. The target space must allow the person to create pages.
  4. Moving into a descendant is refused.
  5. Locked pages block the move and are listed.
  6. Preview is exact and expires in 10 minutes.
  7. A person without edit rights on the source cannot move.
  8. Preview changes nothing.
- **Data:** none.
- **API and events:** `POST /api/pages/move/preview` {ids[], targetSpaceId}.
- **UI:** move dialog with space picker.
- **Repo placement:** `packages/core/src/pages/move-space.ts` (new).
- **Dependencies:** spaces (04.29), tree drag and drop (04.32)
- **Acceptance:**
  - [ ] 1001 pages are refused.
  - [ ] Descendant target is refused.
  - [ ] Locked pages block and are listed.
- **Test plan:** preview tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog mirrors.

### PGS-651 [ ] Permissions on move

- **Parent / sub-features:** parent PGS-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** Pages take the target space default access unless an explicit share exists.
- **Rules and edge cases:**
  1. Pages take the target space default access unless an explicit share exists.
  2. Explicit shares to people stay and are listed in the preview.
  3. Shares that would give access outside the target space policy are dropped and counted.
  4. Public links are removed on move unless the target space allows publishing.
  5. The mover keeps edit access.
  6. A change in who can read is shown as a plain count.
  7. Guest access follows the target space guest rule.
  8. The result is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/pages/move`.
- **UI:** permission summary in the preview.
- **Repo placement:** `packages/core/src/pages/move-perms.ts` (new).
- **Dependencies:** permissions surface (04.21), audit log (PGS-540)
- **Acceptance:**
  - [ ] Public link removed when disallowed.
  - [ ] Mover keeps edit.
  - [ ] Dropped shares counted.
- **Test plan:** permission tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Summary translated.

### PGS-652 [ ] Links and references on move

- **Parent / sub-features:** parent PGS-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** Links to moved pages keep working through ids.
- **Rules and edge cases:**
  1. Links to moved pages keep working through ids.
  2. Links from moved pages to pages the target readers cannot read show locked state.
  3. Backlinks counts are recomputed.
  4. Cross space links get a notice of the change in audience.
  5. Relations to pages left behind stay and are marked.
  6. The report lists links that now cross spaces, up to 50.
  7. Embeds of pages left behind follow their access.
  8. Move never rewrites text.
- **Data:** none.
- **API and events:** same routes.
- **UI:** report panel.
- **Repo placement:** `packages/core/src/pages/move-links.ts` (new).
- **Dependencies:** link index pipeline (05.12)
- **Acceptance:**
  - [ ] IDs keep links alive.
  - [ ] Report caps at 50.
  - [ ] Text is not rewritten.
- **Test plan:** link tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report translated.

### PGS-653 [ ] Undo and history of a move

- **Parent / sub-features:** parent PGS-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** A move can be undone for 24 hours.
- **Rules and edge cases:**
  1. A move can be undone for 24 hours.
  2. Undo returns pages to the old parent and space.
  3. Shares are restored as before.
  4. Edits made after the move are kept.
  5. Undo is blocked if the old space was deleted.
  6. History on each page records the move.
  7. Notifications go to followers once.
  8. Undo is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/pages/move/[id]/undo`.
- **UI:** undo toast.
- **Repo placement:** `packages/core/src/pages/move-undo.ts` (new).
- **Dependencies:** history (04.22)
- **Acceptance:**
  - [ ] Window is 24 hours.
  - [ ] Edits kept.
  - [ ] Deleted space blocks undo.
- **Test plan:** undo tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Toast translated.

### PGS-654 [ ] Move limits and failure

- **Parent / sub-features:** parent PGS-650. Children .1 rules, .2 states, .3 errors.
- **What it does:** A move is atomic per run.
- **Rules and edge cases:**
  1. A move is atomic per run.
  2. Failure rolls back every page.
  3. A timeout at 60 seconds rolls back.
  4. One move runs per person at a time.
  5. Offline moves are queued and validated on reconnect.
  6. An invalid queued move is dropped with a message.
  7. Rate limit is 20 moves per hour.
  8. Limits are labeled proposals.
- **Data:** none.
- **API and events:** same routes.
- **UI:** error states.
- **Repo placement:** `packages/core/src/pages/move-limits.ts` (new).
- **Dependencies:** sync surface (04.24)
- **Acceptance:**
  - [ ] Timeout rolls back.
  - [ ] Second move is refused.
  - [ ] Invalid offline move dropped.
- **Test plan:** failure tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages translated.

# 04.75 Error and state detail for workspace danger actions, property types, property editing and lock scopes

Per state and per error detail that deepens PGS-130, PGS-140, PGS-141, PGS-143 and PGS-144. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-130, 140, 141, 143 and 144 give the main rules; confirmation, conflict and denied states are not written out.

### PGS-890 [ ] Danger action confirmations

- **Parent / sub-features:** deepens PGS-130. Children .1 rules, .2 states, .3 errors.
- **What it does:** Delete needs the workspace name typed and moves to a 30 day recovery window, per PGS-130 rule 2.
- **Rules and edge cases:**
  1. Delete needs the workspace name typed and moves to a 30 day recovery window, per PGS-130 rule 2.
  2. The dialog lists pages, assets and members with counts, per rule 7.
  3. A destructive action in progress blocks a second submission, per rule 6.
  4. Typing a name that differs by case is refused.
  5. A dialog that fails to load counts shows the action disabled with retry.
  6. Archive needs one confirm and no typed name.
  7. Cancel leaves everything unchanged.
  8. The typed name field has no paste block but is cleared on close.
- **Data:** none new.
- **API and events:** workspace endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/workspace/DangerDialog.tsx` (new).
- **Dependencies:** PGS-130
- **Acceptance:**
  - [ ] Wrong name refused.
  - [ ] Counts shown.
  - [ ] Double click does one delete.
- **Test plan:** dialog tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-891 [ ] Archive, leave and key rotation

- **Parent / sub-features:** deepens PGS-130. Children .1 rules, .2 states, .3 errors.
- **What it does:** Archive makes the workspace read only and hides it from the switcher and an owner reverses it any time, per PGS-130 rule 1.
- **Rules and edge cases:**
  1. Archive makes the workspace read only and hides it from the switcher and an owner reverses it any time, per PGS-130 rule 1.
  2. Rotating the sync key invalidates other devices which show a re-pair state, per rule 3.
  3. Leave is for members and an owner must transfer first with an explanation, per rule 4.
  4. Every danger action writes an audit entry visible to owners, per rule 5.
  5. An archived workspace shows a banner naming who archived it and when.
  6. A last owner cannot leave.
  7. Rotation never deletes local data on other devices.
  8. A rotation failure leaves the old key valid.
- **Data:** none new.
- **API and events:** workspace endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspace/danger.ts` (new).
- **Dependencies:** PGS-130
- **Acceptance:**
  - [ ] Re-pair shown.
  - [ ] Last owner cannot leave.
  - [ ] Failure keeps old key.
- **Test plan:** danger tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-892 [ ] Property validation rules

- **Parent / sub-features:** deepens PGS-140. Children .1 rules, .2 states, .3 errors.
- **What it does:** A value that fails validation is kept as entered with a warning marker and excluded from sort and filter until fixed, per PGS-140 rule 1.
- **Rules and edge cases:**
  1. A value that fails validation is kept as entered with a warning marker and excluded from sort and filter until fixed, per PGS-140 rule 1.
  2. Number stores the numeric part and unit string separately, per rule 2.
  3. A date range with end before start is refused with both values shown, per rule 3.
  4. A person plain name never becomes a notification recipient, per rule 6.
  5. A number over 15 significant digits is refused.
  6. A date outside year 1 to 9999 is refused.
  7. A URL needs a scheme of http, https or mailto.
  8. A checkbox accepts true or false only.
- **Data:** none new.
- **API and events:** `PATCH /api/pages/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/properties/types.ts` (new).
- **Dependencies:** PGS-140
- **Acceptance:**
  - [ ] Invalid excluded from sort.
  - [ ] Range order enforced.
  - [ ] Plain name no notify.
- **Test plan:** type tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-893 [ ] Select, relation and type change

- **Parent / sub-features:** deepens PGS-140. Children .1 rules, .2 states, .3 errors.
- **What it does:** A select value whose option was deleted shows raw text with a removed option badge, per PGS-140 rule 4.
- **Rules and edge cases:**
  1. A select value whose option was deleted shows raw text with a removed option badge, per PGS-140 rule 4.
  2. A relation to a trashed page shows trashed with restore and to a deleted page shows missing target with the last title, per rule 5.
  3. Changing a type shows a conversion preview with the failing count and is one undo step, per rule 7.
  4. Options are ordered by the user and capped at 100 per property.
  5. A duplicate option name is refused.
  6. A select with no options shows an empty state with add option.
  7. A conversion with zero failures applies without a preview step.
  8. A relation target in another workspace is refused.
- **Data:** none new.
- **API and events:** `PATCH /api/pages/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/properties/convert.ts` (new).
- **Dependencies:** PGS-140
- **Acceptance:**
  - [ ] Removed option badge.
  - [ ] Preview counts failures.
  - [ ] 101st option refused.
- **Test plan:** convert tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-894 [ ] Property save states

- **Parent / sub-features:** deepens PGS-141. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each row has idle, saving, saved and failed and a failed save keeps the typed value with retry, per PGS-141 rule 1.
- **Rules and edge cases:**
  1. Each row has idle, saving, saved and failed and a failed save keeps the typed value with retry, per PGS-141 rule 1.
  2. A conflict shows both values and asks which to keep and never overwrites silently, per rule 2.
  3. Offline edits queue with a pending badge and resolve in order, per rule 3.
  4. The saved state returns to idle after 2 seconds.
  5. A save on blur is skipped when the value is unchanged.
  6. A conflict choice is one write.
  7. The failed state text names the reason.
  8. The saving state is announced politely.
- **Data:** none new.
- **API and events:** `PATCH /api/pages/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/PropertyRow.tsx` (new).
- **Dependencies:** PGS-141
- **Acceptance:**
  - [ ] Failed keeps value.
  - [ ] Conflict asks.
  - [ ] Order kept offline.
- **Test plan:** save tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-895 [ ] Bulk property edit

- **Parent / sub-features:** deepens PGS-141. Children .1 rules, .2 states, .3 errors.
- **What it does:** Bulk edit is limited to 200 pages and a larger selection is refused with the count, per PGS-141 rule 4.
- **Rules and edge cases:**
  1. Bulk edit is limited to 200 pages and a larger selection is refused with the count, per PGS-141 rule 4.
  2. The preview shows pages whose value differs and pages where the property is absent as two counts, per rule 5.
  3. Clearing is distinct from setting an empty string and both are one undo step restoring all values, per rule 6.
  4. A template locked property is read only and skipped with a count, per rule 7.
  5. A page the user cannot edit is skipped and counted.
  6. The transaction rolls back wholly on a failure.
  7. A selection of one page uses the normal editor.
  8. The result toast states applied and skipped counts.
- **Data:** none new.
- **API and events:** bulk endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/properties/bulk.ts` (new).
- **Dependencies:** PGS-141
- **Acceptance:**
  - [ ] 201 refused.
  - [ ] Skips counted.
  - [ ] Rollback on failure.
- **Test plan:** bulk tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-896 [ ] Lock level rules

- **Parent / sub-features:** deepens PGS-143. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every level shows the same what this blocks list, per PGS-143 rule 1.
- **Rules and edge cases:**
  1. Every level shows the same what this blocks list, per PGS-143 rule 1.
  2. A structural lock blocks move, rename, trash, duplicate to another parent and share link creation but not reading or copying, per rule 2.
  3. Content lock leaves properties editable and full lock blocks both.
  4. Locking with unsaved changes saves them first and says so, per rule 6.
  5. Lock levels are content, full and structural.
  6. A page can hold one level at a time.
  7. Changing level is one history entry.
  8. A locked page shows a lock icon with a text label.
- **Data:** none new.
- **API and events:** lock endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/lock.ts` (new).
- **Dependencies:** PGS-143
- **Acceptance:**
  - [ ] Same blocks list.
  - [ ] Structural allows copy.
  - [ ] Draft saved first.
- **Test plan:** level tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-897 [ ] Inherited locks and background work

- **Parent / sub-features:** deepens PGS-143. Children .1 rules, .2 states, .3 errors.
- **What it does:** A parent lock applies to descendants as an inherited lock shown with the parent name and no record per child, per PGS-143 rule 3.
- **Rules and edge cases:**
  1. A parent lock applies to descendants as an inherited lock shown with the parent name and no record per child, per PGS-143 rule 3.
  2. A child may tighten and never loosen and the attempt names the ancestor, per rule 4.
  3. A running import into a locked page stops with a partial result and a locked at write time report, per rule 5.
  4. A page locked by another member shows who and when, per rule 7.
  5. Moving a page under a locked parent inherits the lock.
  6. Moving out removes the inherited lock.
  7. The lock list is visible to readers.
  8. Depth of inheritance is unlimited and computed at read.
- **Data:** none new.
- **API and events:** lock endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/lock-inherit.ts` (new).
- **Dependencies:** PGS-143
- **Acceptance:**
  - [ ] Child cannot loosen.
  - [ ] Import stops partial.
  - [ ] Move changes inheritance.
- **Test plan:** inherit tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-898 [ ] Unlock and request flow

- **Parent / sub-features:** deepens PGS-144. Children .1 rules, .2 states, .3 errors.
- **What it does:** Unlock is one click for the locker and a request for others with an optional message, per PGS-144 rule 1.
- **Rules and edge cases:**
  1. Unlock is one click for the locker and a request for others with an optional message, per PGS-144 rule 1.
  2. A refused request notifies the requester once and does not re-ask, per rule 4.
  3. An inherited stronger lock refuses unlock naming the ancestor, per rule 5.
  4. An already unlocked page reports already unlocked and refreshes, per rule 6.
  5. The confirm names what becomes editable.
  6. A request message is limited to 500 characters.
  7. A pending request is shown to the locker in notifications.
  8. Requests expire after 30 days.
- **Data:** none new.
- **API and events:** lock endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/unlock.ts` (new).
- **Dependencies:** PGS-144
- **Acceptance:**
  - [ ] Request carries message.
  - [ ] Refusal notifies once.
  - [ ] Already unlocked refreshes.
- **Test plan:** unlock tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-899 [ ] Denied and live lock change

- **Parent / sub-features:** deepens PGS-144. Children .1 rules, .2 states, .3 errors.
- **What it does:** A denied state names the rule and offers the one action that can change it, per PGS-144 rule 2.
- **Rules and edge cases:**
  1. A denied state names the rule and offers the one action that can change it, per PGS-144 rule 2.
  2. A lock change while another person edits makes their editor read only within one second and keeps their draft in a banner with copy, per rule 3.
  3. Every lock and unlock writes a page history entry with actor, time and level, per rule 7.
  4. The banner stays until dismissed.
  5. A draft copy needs one click.
  6. The denied reason is never generic.
  7. A lock change event failure is caught on the next write with the same banner.
  8. History entries are visible to readers.
- **Data:** none new.
- **API and events:** lock endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/LockBanner.tsx` (new).
- **Dependencies:** PGS-144
- **Acceptance:**
  - [ ] Editor read only in 1 s.
  - [ ] Draft kept.
  - [ ] History entry written.
- **Test plan:** denied tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

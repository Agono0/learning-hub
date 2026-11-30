# 08.394 Ambient focus: saved allowlist presets for max focus

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The presets are `listFocusAllowlists`, `createFocusAllowlist`, `updateFocusAllowlist` and `deleteFocusAllowlist` in `packages/db/src/repos/focus-lock.ts`, the input shape is `focusAllowlistInputSchema` in `packages/core/src/focus-lock/index.ts`, and the routes are under `apps/web/src/server/handlers/focus/allowlists/`. The site check during a lock is AMB-39100, and the size limit for a signed proof is AMB-39303.

### AMB-39400 A rename that may reset the rest of a preset

- **Parent / sub-features:** child of AMB-39100, children AMB-39400.1 (the update), AMB-39400.2 (the defaults), AMB-39400.3 (limits)
- **What it does:** Records that `PUT` parses the body with `focusAllowlistInputSchema.partial()`, whose fields carry defaults, and sets the rule that an update changes only the fields it sends.
- **Rules and edge cases:**
  - 1. A `PUT` with only a name leaves the domains, the apps and the default flag as they were.
  - 2. The app never sets the default flag to false, or the lists to empty, because a field was left out.
  - 3. A `PUT` that sends an empty list does empty it, since the person sent it.
  - 4. The preset list screen sends only the field the person edited.
  - 5. A preset that was the default stays the default after a rename.
  - 6. The reply carries the whole saved preset so the screen shows what is stored.
  - 7. A test sends a name alone and compares every other field before and after.
- **Data:** the preset's name, lists and default flag.
- **API and events:** `PUT /api/focus/allowlists/[id]`.
- **UI:** the preset editor; states: renamed.
- **Repo placement:** `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts` and `packages/core/src/focus-lock/index.ts`.
- **Dependencies:** AMB-39100.
- **Acceptance:**
  - [ ] Name alone changes only the name.
  - [ ] No reset by omission.
  - [ ] Sent empty list empties.
  - [ ] Default kept on rename.
  - [ ] Full preset returned.
- **Test plan:** route test (put a name alone on a default preset with three domains), manual script (rename a preset and read it back).
- **Sources:** `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts`, `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[x]` the repo update writes only fields that are not `undefined`; `[ ]` the schema gives `domains`, `apps` and `isDefault` a `.default(...)` and the route calls `.partial()` on it, and whether zod 4.6 fills those defaults for a missing key was not run here and is unverified, so a name-only update may send `[]` and `false` at commit 37105ab.
- **Arabic and RTL:** Names are shown in the script they were typed in.

### AMB-39401 Two presets with one name

- **Parent / sub-features:** child of AMB-39400, children AMB-39401.1 (the create), AMB-39401.2 (the rename), AMB-39401.3 (limits)
- **What it does:** Records that `focus_allowlist_name_idx` makes the name unique, that create turns the failure into a 400, and that rename has no such catch.
- **Rules and edge cases:**
  - 1. A second preset with an existing name is refused with a plain message that the name is taken.
  - 2. A rename to an existing name is refused the same way, with a 409 or 400 and not a server error.
  - 3. Names differing only by case are told apart or refused by one stated rule.
  - 4. The app never shows the database's own error line to the person.
  - 5. A name is trimmed and between 1 and 100 characters, as the schema says now.
  - 6. A rename to the preset's own name is accepted with no change.
  - 7. A test creates two presets with one name and renames a third onto it.
- **Data:** the preset's name.
- **API and events:** `POST` and `PUT` on the allowlists routes.
- **UI:** the preset editor; states: name taken.
- **Repo placement:** both route files and `updateFocusAllowlist`.
- **Dependencies:** AMB-39400.
- **Acceptance:**
  - [ ] Create refused plainly.
  - [ ] Rename refused plainly.
  - [ ] Case rule stated.
  - [ ] No database text shown.
  - [ ] Own name accepted.
- **Test plan:** route test (create twice, rename onto a taken name), manual script (repeat a name in the editor).
- **Sources:** `packages/db/src/schema.ts`, `apps/web/src/server/handlers/focus/allowlists/route.ts`, `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts`.
- **Baseline:** `[x]` the table has `uniqueIndex('focus_allowlist_name_idx')` and `POST` wraps create in a `try` that returns the error message with status 400; `[ ]` `PUT` has no `try`, and how `withRoute` answers a thrown unique error is unverified, at commit 37105ab.
- **Arabic and RTL:** The message is translated.

### AMB-39402 Entries that vanish when a preset is saved

- **Parent / sub-features:** child of AMB-39400, children AMB-39402.1 (the lists), AMB-39402.2 (the person), AMB-39402.3 (limits)
- **What it does:** Records that create and update run each domain and app through `normalizeDomain` and `normalizeExeName` and drop whatever returns empty, and sets that the person is told what was dropped.
- **Rules and edge cases:**
  - 1. An entry that cannot be read as a domain or an app is refused with its text named, and the rest of the list is not saved either.
  - 2. The app never saves a shorter list than the person sent without saying so.
  - 3. The same domain written two ways is stored once.
  - 4. The stored list is what the lock will allow, shown back after save.
  - 5. A person who pastes a full address gets the domain part stored, on the rule in AMB-39100.
  - 6. An empty list is a valid preset that allows only the default domains.
  - 7. A test saves one good and one bad entry and finds the answer names the bad one.
- **Data:** the preset's two lists.
- **API and events:** the same two routes.
- **UI:** the preset editor; states: entry refused.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for create and update.
- **Dependencies:** AMB-39400.
- **Acceptance:**
  - [ ] Bad entry named.
  - [ ] No silent shortening.
  - [ ] Duplicates stored once.
  - [ ] Stored list shown.
  - [ ] Empty list valid.
- **Test plan:** unit (save a list with one bad entry and one repeat), manual script (paste an address and a typo).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` both functions call `.map(normalizeDomain).filter(Boolean)` and `.map(normalizeExeName).filter(Boolean)`; `[ ]` neither de-duplicates nor reports what the filter dropped at commit 37105ab.
- **Arabic and RTL:** Domains stay left to right inside right to left text.

### AMB-39403 Deleting a preset that is in use

- **Parent / sub-features:** child of AMB-39400, children AMB-39403.1 (the delete), AMB-39403.2 (the lock), AMB-39403.3 (limits)
- **What it does:** Records that `deleteFocusAllowlist` removes the row with no check on sessions, and sets what happens to a running lock and to the default.
- **Rules and edge cases:**
  - 1. A lock that is running keeps its frozen snapshot when its preset is deleted, since the snapshot is copied at start.
  - 2. Deleting the default preset leaves no default, and the start sheet then offers only the built-in domains.
  - 3. The delete asks once and names the preset.
  - 4. The `allowlistId` on past sessions stays as it was, with no link to follow, and history shows the snapshot.
  - 5. A delete of a preset that is gone answers not found, as the route does now.
  - 6. An id such as 1.5 is refused as invalid and does not look up a row.
  - 7. The read and the delete run in one transaction so two deletes do not both say yes.
- **Data:** the preset row and past sessions' ids.
- **API and events:** `DELETE /api/focus/allowlists/[id]`.
- **UI:** the preset list; states: deleted.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `deleteFocusAllowlist`.
- **Dependencies:** AMB-39400.
- **Acceptance:**
  - [ ] Running lock keeps its list.
  - [ ] No default is allowed.
  - [ ] One question.
  - [ ] History uses the snapshot.
  - [ ] Bad ids refused.
- **Test plan:** unit (delete a preset during a lock and read the lock), manual script (delete the default and open the start sheet).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts`, `packages/db/src/schema.ts`.
- **Baseline:** `[x]` the session stores `allowSnapshot` at start and `allowlist_id` has no foreign key in the schema, so a delete cannot fail on it; `[ ]` the route tests `!numId` only, so 1.5 reaches the repo, and the select and delete are two statements outside a transaction, at commit 37105ab.
- **Arabic and RTL:** The question names the preset in its own script.

### AMB-39404 Limits of the saved presets

- **Parent / sub-features:** child of AMB-39400, children AMB-39404.1 (the limits), AMB-39404.2 (the person), AMB-39404.3 (checks)
- **What it does:** Holds the limits for presets, and the one-default rule.
- **Rules and edge cases:**
  - 1. At most one preset is the default, and making one the default clears the flag on the others in the same transaction, as create and update do now.
  - 2. The clear runs before the write, so a failed write after it, such as a taken name, rolls the clear back too.
  - 3. The list is ordered with the default first and then by name.
  - 4. A preset has no limit on the number of entries, while a start call allows 100 extra domains, so a limit on saved entries is set by the owner of AMB-39303.
  - 5. A person who has no presets can still start a lock with the built-in domains.
  - 6. The app never lets one preset's edit change another's lists.
  - 7. A reader who reports a missing default finds the flag on exactly one row or none.
- **Data:** the preset rows.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` and `packages/core/src/focus-lock/index.ts`.
- **Dependencies:** AMB-39400.
- **Acceptance:**
  - [ ] One default at most.
  - [ ] Clear rolls back with a failure.
  - [ ] Default listed first.
  - [ ] Entry limit left to its owner.
  - [ ] No presets still starts.
- **Test plan:** unit (make a second default, then fail a rename in the same call), manual script (read the list order).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[x]` create and update call `tx.update(focusAllowlists).set({ isDefault: false })` inside `withTransaction` before the write, and the list orders by `desc(isDefault)` then `name`; `[ ]` `domains` and `apps` have no `.max()` count in `focusAllowlistInputSchema` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

# 09.110 Page slugs and links

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A slug is only a readable name and grants no access.

### COL-1130 Page slug

- **Parent / sub-features:** parent COL-010, children COL-1130.1 to COL-1130.2
- **What it does:** Gives a shared page a readable link ending.
- **Rules and edge cases:**
  1. A slug is 3 to 60 characters of lowercase letters, digits and hyphens (proposal).
  2. Non Latin titles get a slug from a transliteration or the page id.
  3. A slug is unique inside a workspace.
  4. A clash adds a short number suffix.
  5. The page id always works as a link, whatever the slug.
  6. A test asserts that the id link works after the slug changes.
- **Data:** slug column; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/:id` field `slug`.
- **UI:** a slug field.
- **Repo placement:** `packages/core/src/pages/slug.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Format enforced.
  - [ ] Id link works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No slug exists.
- **Arabic and RTL:** Arabic titles fall back to the page id, so links stay ASCII.

### COL-1131 Slug change and old links

- **Parent / sub-features:** parent COL-1130, children COL-1131.1 to COL-1131.2
- **What it does:** Keeps old links alive.
- **Rules and edge cases:**
  1. Old slugs redirect to the current page for 365 days (proposal).
  2. A redirect keeps the query and fragment.
  3. An old slug cannot be taken by another page during that time.
  4. The owner can release an old slug early.
  5. A redirect is a plain 301 style move for web and an in app jump for the app.
  6. A test asserts that old slugs are reserved.
- **Data:** old slug rows; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** an old links list.
- **Repo placement:** `packages/core/src/pages/slug-redirect.ts` (new)
- **Dependencies:** COL-1130
- **Acceptance:**
  - [ ] Redirect works.
  - [ ] Reserved.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No redirect exists.
- **Arabic and RTL:** None.

### COL-1132 Reserved slugs

- **Parent / sub-features:** parent COL-1130, children COL-1132.1 to COL-1132.2
- **What it does:** Blocks names that clash with the app.
- **Rules and edge cases:**
  1. Slugs equal to app routes such as settings or api are refused.
  2. The list is kept in code and tested.
  3. Slugs that look like page ids are refused.
  4. A refused slug returns the reason.
  5. Case is folded before checks.
  6. A test asserts that route names are refused.
- **Data:** none.
- **API and events:** error code `slug_reserved`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/pages/slug-reserved.ts` (new)
- **Dependencies:** COL-1130
- **Acceptance:**
  - [ ] Routes refused.
  - [ ] Case folded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No slug check exists.
- **Arabic and RTL:** Error text is translated.

### COL-1133 Link access and slug

- **Parent / sub-features:** parent COL-1130, children COL-1133.1 to COL-1133.2
- **What it does:** States that a slug grants nothing.
- **Rules and edge cases:**
  1. Knowing a slug gives no access.
  2. Access follows the page share rules.
  3. A slug is not secret and may appear in history.
  4. A no access visitor sees the same page as for the id link.
  5. The page title is not shown to visitors without access.
  6. A test asserts that the title is hidden without access.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/pages/slug-access.ts` (new)
- **Dependencies:** COL-1130
- **Acceptance:**
  - [ ] No access without share.
  - [ ] Title hidden.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No slug access rule exists.
- **Arabic and RTL:** None.

### COL-1134 Slug auto suggestion

- **Parent / sub-features:** parent COL-1130, children COL-1134.1 to COL-1134.2
- **What it does:** Suggests a slug when a page is first shared.
- **Rules and edge cases:**
  1. The suggestion comes from the title.
  2. The member can edit it before saving.
  3. Stop words are not removed in version one.
  4. A title change after sharing never changes the slug by itself.
  5. Suggestions are made locally.
  6. A test asserts that titles do not change slugs by themselves.
- **Data:** none.
- **API and events:** none.
- **UI:** a suggestion field.
- **Repo placement:** `packages/core/src/pages/slug-suggest.ts` (new)
- **Dependencies:** COL-1130
- **Acceptance:**
  - [ ] Local only.
  - [ ] No auto change.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No suggestion exists.
- **Arabic and RTL:** Arabic titles suggest the id.

### COL-1135 Slug sync

- **Parent / sub-features:** parent COL-1130, children COL-1135.1 to COL-1135.2
- **What it does:** States how slugs merge.
- **Rules and edge cases:**
  1. Two members setting a slug at once resolve by server order.
  2. The loser sees a clash message with a suffix offer.
  3. Offline changes check the clash on reconnect.
  4. A rename rejected on reconnect keeps the old slug.
  5. The member is told once.
  6. A test asserts that the old slug is kept.
- **Data:** none.
- **API and events:** error code `slug_taken`.
- **UI:** a clash message.
- **Repo placement:** `packages/core/src/pages/slug-merge.ts` (new)
- **Dependencies:** COL-1130
- **Acceptance:**
  - [ ] Server order wins.
  - [ ] Old slug kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No slug merge exists.
- **Arabic and RTL:** Message text is translated.

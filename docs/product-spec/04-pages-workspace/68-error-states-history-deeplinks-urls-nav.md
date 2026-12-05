# 04.68 Error and state detail for navigation history, deep links, page URLs and the navigation model

**Status:** reachable - `apps/web/src/components/nav.ts` exists and the import graph reaches it; `apps/web/tests/branched-nav.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-081, PGS-083, PGS-084 and PGS-085. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-081, 083, 084 and 085 give the main rules; malformed input and failure states are not written out.

### PGS-820 [ ] History recording rules

- **Parent / sub-features:** deepens PGS-081. Children .1 rules, .2 states, .3 errors.
- **What it does:** An entry is recorded on a route change to a different page and not on a query only change, per PGS-081 rule 1.
- **Rules and edge cases:**
  1. An entry is recorded on a route change to a different page and not on a query only change, per PGS-081 rule 1.
  2. Opening the same page twice in a row records one entry, per rule 2.
  3. History is per tab and capped at 50 with the oldest dropped, per rule 4.
  4. A new navigation after back drops the forward entries.
  5. Opening in a new tab starts an empty history.
  6. Redirects replace the current entry.
  7. A modal open or close records nothing.
  8. The stack lives in memory only.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/nav-history.ts` (new).
- **Dependencies:** PGS-081
- **Acceptance:**
  - [ ] Same page twice one entry.
  - [ ] 51st drops oldest.
  - [ ] Query change records nothing.
- **Test plan:** history tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-821 [ ] History restore and ends

- **Parent / sub-features:** deepens PGS-081. Children .1 rules, .2 states, .3 errors.
- **What it does:** Back restores scroll and selection and forward restores them again, per PGS-081 rule 3.
- **Rules and edge cases:**
  1. Back restores scroll and selection and forward restores them again, per PGS-081 rule 3.
  2. A deleted or revoked page is skipped with a brief notice, per rule 5.
  3. Controls are disabled at the ends and never hidden, per rule 6.
  4. Shortcuts are Alt Left and Alt Right and Cmd bracket on macOS.
  5. If every earlier entry is skipped back stays disabled.
  6. A reload clears history and the UI never claims otherwise, per rule 7.
  7. Restore waits for the page to render before scrolling.
  8. A restore that cannot find the selection leaves scroll only.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/NavButtons.tsx` (new).
- **Dependencies:** PGS-081
- **Acceptance:**
  - [ ] Skipped page notice.
  - [ ] Disabled at ends.
  - [ ] Reload clears.
- **Test plan:** restore tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-822 [ ] Deep link resolution

- **Parent / sub-features:** deepens PGS-083. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every scheme target has a web path equivalent and apps translate the scheme, per PGS-083 rule 1.
- **Rules and edge cases:**
  1. Every scheme target has a web path equivalent and apps translate the scheme, per PGS-083 rule 1.
  2. An unreadable target opens the standard not found page, per rule 2.
  3. A block link scrolls and highlights for two seconds and a missing block opens the top with a notice, per rule 3.
  4. A search link runs on arrival and keeps the query editable, per rule 4.
  5. Supported targets are page, block, row, search and graph-view.
  6. Unknown target kinds show the friendly error page.
  7. A link to a row inside a trashed database says trash.
  8. Resolution never reveals whether an id exists.
- **Data:** none new.
- **API and events:** web paths.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/deep-link.ts` (new).
- **Dependencies:** PGS-083
- **Acceptance:**
  - [ ] Unreadable is not found.
  - [ ] Missing block opens top.
  - [ ] Search stays editable.
- **Test plan:** link tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-823 [ ] Deep link safety

- **Parent / sub-features:** deepens PGS-083. Children .1 rules, .2 states, .3 errors.
- **What it does:** A malformed target shows a friendly error page with a link home and never crashes the router, per PGS-083 rule 6.
- **Rules and edge cases:**
  1. A malformed target shows a friendly error page with a link home and never crashes the router, per PGS-083 rule 6.
  2. Links never carry credentials or tokens in the query, per rule 7.
  3. The scheme registers only when the app is installed, per rule 5.
  4. Copy link always copies the web form.
  5. Query parameters outside the allow list are dropped.
  6. A scheme link with an over 2000 character target is refused.
  7. A link opened while signed out goes to sign in and then to the target.
  8. The target survives the sign in redirect.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/deep-link-validate.ts` (new).
- **Dependencies:** PGS-083
- **Acceptance:**
  - [ ] Malformed shows error page.
  - [ ] No tokens in query.
  - [ ] Target survives sign in.
- **Test plan:** safety tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-824 [ ] URL and slug rules

- **Parent / sub-features:** deepens PGS-084. Children .1 rules, .2 states, .3 errors.
- **What it does:** The id is authoritative and a stale slug redirects with 301, per PGS-084 rule 1.
- **Rules and edge cases:**
  1. The id is authoritative and a stale slug redirects with 301, per PGS-084 rule 1.
  2. The slug is transliterated for Latin and percent encoded for Arabic, 60 characters at most, with a numeric suffix on collision, per rule 2.
  3. A rename updates the slug and the browser title without a reload, per rule 3.
  4. The slug never contains a slash or a control character.
  5. An empty title gives the slug untitled.
  6. Truncation never cuts a percent escape in half.
  7. A redirect keeps the query string.
  8. The slug field is stored on pages and updated on rename.
- **Data:** none new.
- **API and events:** `/p/<id>`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/slug.ts` (new).
- **Dependencies:** PGS-084
- **Acceptance:**
  - [ ] Stale slug 301.
  - [ ] Arabic percent encoded.
  - [ ] No split escape.
- **Test plan:** slug tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-825 [ ] URL state and tokens

- **Parent / sub-features:** deepens PGS-084. Children .1 rules, .2 states, .3 errors.
- **What it does:** The query carries active tab, a view filter and a search term and never transient state, per PGS-084 rule 4.
- **Rules and edge cases:**
  1. The query carries active tab, a view filter and a search term and never transient state, per PGS-084 rule 4.
  2. The back button after a redirect replaces the entry, per rule 5.
  3. A share token stays in the path and never in the query, per rule 6.
  4. A row URL is page id plus row query, per rule 7.
  5. A bad row id opens the page and shows a notice.
  6. Unknown query keys are ignored and kept out of shared links.
  7. A token path for a revoked share shows the not found page.
  8. Tokens are not written to analytics or logs.
- **Data:** none new.
- **API and events:** `/p/<pageId>?row=`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/url-state.ts` (new).
- **Dependencies:** PGS-084
- **Acceptance:**
  - [ ] Transient state not in URL.
  - [ ] Token in path only.
  - [ ] Bad row shows notice.
- **Test plan:** url state tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-826 [ ] Navigation entry rules

- **Parent / sub-features:** deepens PGS-085. Children .1 rules, .2 states, .3 errors.
- **What it does:** An entry declares path, label, icon, group, minimum shell and an optional badge source, per PGS-085 rule 1.
- **Rules and edge cases:**
  1. An entry declares path, label, icon, group, minimum shell and an optional badge source, per PGS-085 rule 1.
  2. The active entry is the longest matching prefix and never two at once, per rule 4.
  3. A duplicate path is refused at build time by a unit test, per rule 7.
  4. A badge source failure leaves no badge and no error, per rule 5.
  5. An entry for a minimum shell not matching is not rendered.
  6. Labels are translated and never truncated in the sheet.
  7. Order inside a group follows list order.
  8. Hidden entries cannot be reached by keyboard.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/nav.ts` (exists).
- **Dependencies:** PGS-085
- **Acceptance:**
  - [ ] Duplicate path fails test.
  - [ ] Longest prefix wins.
  - [ ] Badge failure silent.
- **Test plan:** nav tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-827 [ ] Shell behavior

- **Parent / sub-features:** deepens PGS-085. Children .1 rules, .2 states, .3 errors.
- **What it does:** The phone tab bar shows at most five entries with the rest in More, and the user picks which five with a reset, per PGS-085 rule 2.
- **Rules and edge cases:**
  1. The phone tab bar shows at most five entries with the rest in More, and the user picks which five with a reset, per PGS-085 rule 2.
  2. The tablet rail shows icons with accessible names and expands on hover on a wide tablet, per rule 3.
  3. The More sheet closes on navigation, Escape and backdrop click and returns focus, per rule 6.
  4. A chosen set of five that contains a removed entry is repaired to defaults.
  5. Picking a sixth entry asks which to replace.
  6. Choice is per device.
  7. Safe area insets apply on the phone bar.
  8. The tab bar never covers content at the bottom.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/MoreSheet.tsx` (new).
- **Dependencies:** PGS-085
- **Acceptance:**
  - [ ] Max five tabs.
  - [ ] Focus returns on close.
  - [ ] Repair removed entry.
- **Test plan:** shell tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

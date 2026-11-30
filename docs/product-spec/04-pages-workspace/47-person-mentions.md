# 04.47 Person mentions in pages

Mentioning a member with an at sign. Notifications are lane 04 PGS-28x; this file owns the mention itself.

Research: `../research/notion-inventory-02-blocks.md`, `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No person mention exists.

### PGS-570 [ ] Mention syntax and picker

- **Parent / sub-features:** parent PGS-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** Typing an at sign opens a member picker.
- **Rules and edge cases:**
  1. Typing an at sign opens a member picker.
  2. The picker searches name and handle and shows 8 results.
  3. Selecting inserts a mention chip with the member id.
  4. Escape closes the picker and leaves the text.
  5. Guests appear only if they can see the page.
  6. A member who cannot read the page shows a warning before insert.
  7. A mention is one inline node.
  8. Deleting the chip removes the mention.
- **Data:** none.
- **API and events:** Editor suggestion source `GET /api/members/search?q=&pageId=`.
- **UI:** Inline popup of 8 rows with avatar and name.
- **Repo placement:** `packages/editor/src/mention.ts` (new).
- **Dependencies:** members directory (04.41), editor package
- **Acceptance:**
  - [ ] The picker warns when the member cannot read the page.
  - [ ] Escape leaves the typed text as is.
  - [ ] Backspace on the chip deletes the whole mention.
- **Test plan:** mention tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-571 [ ] Mention display

- **Parent / sub-features:** parent PGS-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** The chip shows the current display name.
- **Rules and edge cases:**
  1. The chip shows the current display name.
  2. A renamed member updates everywhere.
  3. A removed member shows as Former member.
  4. Hover shows a small card with role.
  5. Chips are not colored by role alone.
  6. A chip is readable by screen readers as mention of name.
  7. Long names truncate at 24 characters in chips.
  8. Copy as text keeps the at sign and name.
- **Data:** none.
- **API and events:** `GET /api/members/[id]/card`.
- **UI:** Chip with name and a hover card showing role.
- **Repo placement:** `apps/web/src/components/editor/MentionChip.tsx` (new).
- **Dependencies:** PGS-570, PGS-520
- **Acceptance:**
  - [ ] A renamed member updates in all pages without edit.
  - [ ] A removed member shows Former member.
  - [ ] Names over 24 characters truncate in the chip only.
- **Test plan:** display tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-572 [ ] Mention notifications

- **Parent / sub-features:** parent PGS-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** A new mention notifies the member once.
- **Rules and edge cases:**
  1. A new mention notifies the member once.
  2. Editing text around it does not renotify.
  3. Removing and readding within 10 minutes does not renotify.
  4. A notice respects quiet hours.
  5. Mentions in drafts notify on publish only.
  6. A member can mute mentions per page.
  7. A mention of someone without access offers a share action.
  8. Notices carry no private text beyond one line.
- **Data:** none.
- **API and events:** `POST` internal job `mention.notify`; emits `mention.created`.
- **UI:** Notification row with one line of context.
- **Repo placement:** `packages/core/src/mentions/notify.ts` (new).
- **Dependencies:** PGS-570, notifications (04.28)
- **Acceptance:**
  - [ ] Editing around an existing mention sends no new notice.
  - [ ] Remove and re-add within 10 minutes sends no new notice.
  - [ ] Quiet hours delay the notice.
- **Test plan:** notify tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-573 [ ] Mentions list

- **Parent / sub-features:** parent PGS-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each member sees pages that mention them.
- **Rules and edge cases:**
  1. Each member sees pages that mention them.
  2. The list shows page, line and time.
  3. Mentions in trash are hidden.
  4. The list loads 50 at a time.
  5. A mention can be marked done.
  6. Done state is private.
  7. Filter is open, done or all.
  8. Counts show on the sidebar.
- **Data:** none.
- **API and events:** `GET /api/me/mentions?state=open|done|all&cursor=`; `PATCH /api/me/mentions/[id]`.
- **UI:** Sidebar item with count and a list with Done toggles.
- **Repo placement:** `apps/web/src/components/mentions/MentionList.tsx` (new).
- **Dependencies:** PGS-570
- **Acceptance:**
  - [ ] Trashed pages are hidden from the list.
  - [ ] Done state is private to the person.
  - [ ] The list pages 50 at a time.
- **Test plan:** list tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-574 [ ] Mention privacy

- **Parent / sub-features:** parent PGS-570. Children .1 rules, .2 states, .3 errors.
- **What it does:** Mentions never reveal pages a person cannot read.
- **Rules and edge cases:**
  1. Mentions never reveal pages a person cannot read.
  2. Mention data is removed on account deletion.
  3. Exports keep the display name, not the id.
  4. Public pages show the name only if the member allows it.
  5. Public pages otherwise show Someone.
  6. Mentions are not shown in public graph data.
  7. Guest mentions follow guest rules.
  8. Rules apply to previews and notifications.
- **Data:** none.
- **API and events:** Read path filters in `GET /api/pages/[id]` publish and export output.
- **UI:** Public page shows Someone unless the member opted in.
- **Repo placement:** `packages/core/src/mentions/privacy.ts` (new).
- **Dependencies:** PGS-570, publish (04.18)
- **Acceptance:**
  - [ ] A public page never exposes member ids.
  - [ ] Exports keep names, not ids.
  - [ ] Account deletion removes mention data.
- **Test plan:** privacy tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

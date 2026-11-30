# 17.30 Inbox home and item views

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the inbox layout, views, composer shortcuts, refresh, empty state, item detail and keyboard use. Core capture is 17.1 to 17.16.

### HMS-001 Inbox home layout

- **Parent / sub-features:** HMS-000 capture home. Children HMS-002 to HMS-008.
- **What it does:** The inbox home as built: a tabbed triage list with no composer, no filters, no age and no row virtualization. The capture composer is a different screen (the HUD modal). This entry now states the real layout and the gaps.
- **Rules and edge cases:**
  1. Verified (page on main): the page is a header, a four tab bar (New, Deferred, Accepted, Discarded; the tab is component state, not in the address, so a refresh returns to New), an optional undo notice, and a list of cards. Each card shows the capture text (`dir=auto`, preserved line breaks), then one line with the source title, else the source address, else the words 'Quick capture', then 'back on <date>' for deferred and the accepted reference for accepted ones.
  2. Verified: there is no composer on the page. Capture is typed in the HUD modal (`QuickHudModal`, Quick Capture tab: one text box and an optional address, sent to the capture route; on success a 'Saved to Learning HUB inbox!' line shows for 2 seconds). A capture typed there is only visible after the learner opens the inbox page and the New tab refetches (no live update was read).
  3. Verified: the HUD form sends nothing when the text is blank and does not show an error when the request fails (`if (res.ok)` has no else branch), so a failed capture leaves the text in the box and says nothing.
  4. Verified: there is no filter, no search, no sort control, no tag chips (the item has `tags` but the row does not show them) and no age or date on a new capture row; the list is newest first from the server (cap 200 by default, folder 55).
  5. Verified: rows are not virtualized; every item renders as a card with its own state. Each card with an open form holds 6 pieces of local state, so 200 cards hold up to 1200 small state values (by reading, not measured).
  6. Verified: actions are four buttons per open row (Accept as note, Accept as card, Defer, Discard) and Restore on a discarded row; there is no swipe, no key action and no pin or archive (the table has no pin or archive column).
  7. Verified: the `quick_captures` table has `text`, `source_url`, `source_title`, `tags` (json, nullable), `processed` (boolean) and `created_at`; the page's states (`new`, `deferred`, `accepted`, `discarded`) and the defer date and accepted reference are fields of a newer capture table described in folder 55, which this branch's schema does not contain (unverified from here).
  8. Rule: add an age line (`2 h ago`, with the exact time in a tooltip) and tags to the row; an address-only capture shows the host name rather than the full address.
  9. Rule: the tab goes into the address (`?tab=deferred`) so refresh, back and shared links keep it, and a tab shows its count when under 100 (`New 12`).
  10. Rule: filters are a single search box over capture text and title (case and Arabic fold per ARS-001) and a source chip (HUD, extension, CLI); a sort toggle for newest or oldest first.
  11. Rule: the list virtualizes above 100 rows; window of 20 rows plus overscan 10; focus and the open form survive scrolling.
  12. Rule: keys when a row is focused: `a` accept as note, `c` accept as card, `d` defer, `x` discard, `u` undo; all four also exist as buttons and the keys come from the shortcut registry.
  13. Rule: a failed capture in the HUD keeps the text and shows an error line with a retry control.
- **Data:** No new column for the layout. Row fields shown: `text`, `source_title`, `source_url`, `tags`, `created_at`, plus the state fields of the newer table. Proposed `capture_source` (hud, extension, cli) if not already stored (unverified).
- **API and events:** Reads and mutations as in folder 55 (`GET /api/capture/items?state=&today=` and four POST routes); the HUD capture route on this branch (`POST /api/hud/capture`: `text` required, `sourceUrl` a URL or empty, optional `sourceTitle` and `tags`).
- **UI:** Tab bar with counts, search box, source chips, sort toggle, virtualized list, per row age and tags, key hints in tooltips, an error line in the HUD form.
- **Repo placement:** `packages/core/src/capture/home.ts` (new), tests `packages/core/tests/home.test.ts` (new)
- **Dependencies:** MSC-003, QRY-003
- **Acceptance:**
  - [ ] Opening `/inbox?tab=deferred` shows the Deferred tab and a refresh keeps it.
  - [ ] A row shows its age and tags.
  - [ ] With 300 captures only about 30 row elements are in the document.
  - [ ] Pressing `d` on a focused row opens the defer form.
  - [ ] A failed HUD capture shows an error and keeps the text.
  - [ ] The search box finds an Arabic capture typed without diacritics.
- **Test plan:** Tests (web, new; page tests on main were not read): `tab_in_address_survives_refresh`, `tab_count_under_100`, `row_shows_source_title_else_url_else_quick_capture`, `row_shows_age_and_tags`, `address_only_capture_shows_host`, `search_arabic_fold`, `source_chip_filters`, `sort_oldest_first`, `virtualized_300_rows_renders_about_30`, `focus_survives_scroll`, `key_a_c_d_x_u_map_to_actions`, `hud_blank_text_sends_nothing`, `hud_failure_keeps_text_and_shows_error` (fails today), `undo_notice_after_discard`.
- **Sources:** `apps/web/app/inbox/page.tsx` (279 lines, read in full) as it stands on `origin/main` at commit 16a06ea1 (this branch's checkout does not contain the file; folder 55 describes the same page in more detail), the `quick_captures` table in `packages/db/src/schema.ts` (lines 1630 to 1644, on this branch) and `apps/web/src/components/QuickHudModal.tsx` (the HUD capture form, on this branch); all by reading, none run.
- **Baseline:** `[~]` the tabbed triage page exists on main (read); the composer lives in the HUD modal, not on the page; age, tags, filters, sort, address stored tab, virtualization, key actions and HUD error handling are `[ ]`; swipe, pin and archive have no column behind them.
- **Arabic and RTL:** Capture text keeps its own direction (`dir=auto` on the text, verified); the page's own labels are English literals and need catalog keys; the tab bar and row buttons mirror in right to left.

### HMS-002 Card and list views

- **Parent / sub-features:** HMS-001.
- **What it does:** Users switch between a compact list and a card view with previews.
- **Rules and edge cases:**
  1. Cards show a text preview and thumbnail.
  2. List is the default.
  3. Choice is per device.
  4. Density option: comfortable or compact.
  5. Keyboard moves by item.
  6. Previews hide locked items.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a view toggle.
- **Repo placement:** `packages/core/src/capture/views.ts` (new), tests `packages/core/tests/views.test.ts` (new)
- **Dependencies:** HMS-001, LKS-003
- **Acceptance:**
  - [ ] Two views.
  - [ ] Density option.
  - [ ] Locked hidden.
  - [ ] Per device.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-003 Capture composer shortcuts

- **Parent / sub-features:** HMS-001.
- **What it does:** Typing shortcuts add tags, set a course and pin from the composer.
- **Rules and edge cases:**
  1. Hash adds a tag.
  2. At sign sets a course.
  3. Exclamation pins (proposal).
  4. Shortcuts shown in a hint.
  5. Can be turned off.
  6. Works with Arabic text.
- **Data:** none.
- **API and events:** none.
- **UI:** hints.
- **Repo placement:** `packages/core/src/capture/composer.ts` (new), tests `packages/core/tests/composer.test.ts` (new)
- **Dependencies:** HMS-001
- **Acceptance:**
  - [ ] Three shortcuts.
  - [ ] Hint.
  - [ ] Off option.
  - [ ] Arabic works.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** shortcut symbols work in RTL text and are tested.

### HMS-004 Pull to refresh and sync cues

- **Parent / sub-features:** HMS-001.
- **What it does:** A refresh action pulls changes and shows result text.
- **Rules and edge cases:**
  1. Pull and button both exist.
  2. Result says updated or nothing new.
  3. Failure says what failed.
  4. Offline says offline.
  5. Reduced motion shows static cue.
  6. Not required for sync.
- **Data:** none.
- **API and events:** none.
- **UI:** a refresh control.
- **Repo placement:** `packages/core/src/capture/refresh.ts` (new), tests `packages/core/tests/refresh.test.ts` (new)
- **Dependencies:** ONM-001
- **Acceptance:**
  - [ ] Pull and button.
  - [ ] Result text.
  - [ ] Offline text.
  - [ ] Reduced motion.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-005 Empty inbox state

- **Parent / sub-features:** HMS-001.
- **What it does:** The empty state as built: one fixed message for every tab, and the same message when a request fails. This entry sets what each tab says and separates empty from failed.
- **Rules and edge cases:**
  1. Verified (page on main): when the list is empty the page shows an inbox icon (hidden from screen readers), the title 'Nothing here' and the sentence 'Captures from the quick HUD, the browser extension and the CLI show up in New.' The same text is shown on the Deferred, Accepted and Discarded tabs, where it is wrong or unhelpful (a learner on Discarded is told to look in New).
  2. Verified: there is no error branch: the loading state is a block skeleton (`h-32`), and a failed request leaves the data undefined so the page shows 'Nothing here' as if the inbox were empty; a learner can therefore believe captures were lost when only the read failed.
  3. Verified: the capture routes listed three sources by name (HUD, extension, CLI) in a fixed sentence; the text does not check which of them the learner has set up and gives no steps or links.
  4. Rule: one message per tab. New: 'Nothing waiting. Captures from the places you have turned on arrive here.' with a list of the enabled capture routes (HUD, extension, CLI, mobile, share sheet) each with a link to its setup; Deferred: 'Nothing is waiting for a later day.'; Accepted: 'Nothing accepted yet. Accepted captures show the note or card they became.'; Discarded: 'Nothing discarded. Discarded captures stay here and can be restored.'
  5. Rule: a failed read shows an error callout with the reason and a Retry button, never the empty state; a retry that works clears it.
  6. Rule: no guilt text and no streak language: no 'you are behind' on a long list and no praise on an empty one; a celebratory line is off by default and a setting allows it once a day at most.
  7. Rule: the empty state is a status region (`role=status`) so a screen reader hears it when the last item leaves, and the icon stays hidden from assistive technology.
  8. Rule: when a tab empties because the learner just triaged the last item, the focus moves to the tab bar, not to the page start.
  9. Rule: all strings come from the message catalog with Arabic versions; the route list names are keys, not literals.
- **Data:** No new column. The enabled capture routes come from the settings of CAP and the extension pairing, whichever exists (not read).
- **API and events:** Reads of the existing list route; the retry re-sends the same read.
- **UI:** An empty state per tab, an error callout with Retry, a status region, focus handling after the last triage.
- **Repo placement:** `packages/core/src/capture/empty.ts` (new), tests `packages/core/tests/empty.test.ts` (new)
- **Dependencies:** CHR-002
- **Acceptance:**
  - [ ] The Discarded tab empty message says discarded items can be restored, not 'look in New'.
  - [ ] A failed read shows an error and a Retry control, not 'Nothing here'.
  - [ ] The New tab lists only capture routes that are turned on.
  - [ ] No message mentions a streak, a backlog or praise by default.
  - [ ] After the last New item is accepted, focus is on the tab bar and a screen reader announces the empty message.
  - [ ] The empty message renders in Arabic when the language is Arabic.
- **Test plan:** Tests (web, new): `new_tab_empty_lists_enabled_routes`, `deferred_tab_empty_message`, `accepted_tab_empty_message`, `discarded_tab_empty_message_mentions_restore`, `failed_read_shows_error_not_empty` (fails today), `retry_clears_error`, `empty_state_is_status_region`, `icon_hidden_from_assistive_tech`, `focus_moves_to_tab_bar_after_last_item`, `no_celebration_by_default`, `celebration_once_a_day_when_enabled`, `empty_messages_have_arabic_keys`.
- **Sources:** `apps/web/app/inbox/page.tsx` (279 lines, read in full) as it stands on `origin/main` at commit 16a06ea1 (this branch's checkout does not contain the file; folder 55 describes the same page in more detail), the `quick_captures` table in `packages/db/src/schema.ts` (lines 1630 to 1644, on this branch) and `apps/web/src/components/QuickHudModal.tsx` (the HUD capture form, on this branch); all by reading, none run.
- **Baseline:** `[~]` an empty state exists (one fixed message, icon hidden from assistive tech, read on main); per tab messages, route list, error branch, status role, focus handling and Arabic strings are `[ ]`; observed defect by reading: a failed read looks like an empty inbox.
- **Arabic and RTL:** Empty messages need Arabic keys; the icon mirrors only if it is directional (an inbox icon is not).

### HMS-006 Item detail view

- **Parent / sub-features:** HMS-001.
- **What it does:** An item page shows content, source, tags, links and history in tabs or sections.
- **Rules and edge cases:**
  1. Sections: content, source, links, history.
  2. Edit in place.
  3. Back keeps scroll.
  4. Delete to trash.
  5. Share per CLN-001.
  6. Print per SYS-007.
- **Data:** none.
- **API and events:** none.
- **UI:** a detail page.
- **Repo placement:** `packages/core/src/capture/detail.ts` (new), tests `packages/core/tests/detail.test.ts` (new)
- **Dependencies:** CLN-001, SYS-007
- **Acceptance:**
  - [ ] Four sections.
  - [ ] Edit in place.
  - [ ] Back keeps scroll.
  - [ ] Trash.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-007 Keyboard navigation in the inbox

- **Parent / sub-features:** HMS-001.
- **What it does:** J and K move, Enter opens, E archives, with the shortcuts in the help overlay.
- **Rules and edge cases:**
  1. Keys from the registry.
  2. No conflict with typing in the composer.
  3. Focus ring follows.
  4. Multi select with Shift.
  5. Help overlay lists them.
  6. Off option for screen reader users with their own keys.
- **Data:** registry.
- **API and events:** none.
- **UI:** a shortcut set.
- **Repo placement:** `packages/core/src/capture/inbox-keys.ts` (new), tests `packages/core/tests/inbox-keys.test.ts` (new)
- **Dependencies:** PSG-001, PAL-006
- **Acceptance:**
  - [ ] Keys work.
  - [ ] No composer conflict.
  - [ ] Multi select.
  - [ ] Off option.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-008 Home evidence table

- **Parent / sub-features:** HMS-001.
- **What it does:** A table lists home features with state and test method.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Methods named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/home-evidence.ts` (new), tests `packages/core/tests/home-evidence.test.ts` (new)
- **Dependencies:** HMS-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Methods.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

# 33.08 Journal gaps in the daily editor and its entry points

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

Header: code read on branch docs/product-spec-1 (head 001cacf429b46026bbbd65e1d39731d27d6fb31a). Template: `../00-entry-template.md`. Prefix JRA. This file holds three gaps in the shipped journal page that no other entry in this folder owns. Each is a missing behavior found by reading `apps/web/app/journal/page.tsx` and the places that link to it. Gaps already described elsewhere are not repeated: deletion is in JRA-701, the weekly view's missing navigation is in JRA-304, and answering prompts is in JRA-602. Draft recovery for capture is owned by QCP-004 in `../17-capture/02-quick-capture.md`; the entry below is limited to the journal page's own state.

### JRA-801 A page left open across local midnight saves yesterday's text onto the new day

- **Parent / sub-features:** area 33. Sibling JRA-802. Related JRA-202.
- **What it does:** The daily view computes today's date on each render. A person who opens the page in the evening, writes, and saves after midnight sends the evening's text to the new date.
- **Rules and edge cases:**
  - 1. `today = dayKey(new Date(), tz)` is evaluated in the component body, so it changes the first time the page re-renders after midnight, for example on a click or a keystroke.
  - 2. The form state (mood, small wins, gratitude, worry dump) is held in `useState` and is not reset when `today` changes.
  - 3. The pre-fill effect runs only while the form is untouched, so it does not reload for the new date, and the form keeps showing the old text under the new date label.
  - 4. A save then posts the old text with the new `date`. The new date has no row, so the response is a create with `xpAwarded: 15`, and the evening's date may still have no entry.
  - 5. The range query is keyed by the week start and today, so its key changes at midnight and it refetches, which makes the stale form look intentional.
  - 6. On Mondays the week start also changes, so the weekly tab silently shows a new week.
- **Data:** no new data.
- **API and events:** `POST /api/journal` with the new date.
- **UI:** the daily view's date label (`<p className="label">{today}</p>`) is the only signal that the day changed.
- **Repo placement:** `apps/web/app/journal/page.tsx`.
- **Dependencies:** JRA-202, JRA-201.
- **Acceptance:**
  - [ ] When the date changes while the form holds unsaved text, the page asks which date to save to.
  - [ ] The page reloads the stored entry for the new date when the form is untouched.
  - [ ] A save after midnight cannot silently create the next day's entry from the previous evening's text.
- **Test plan:** a UI test with a fake clock that moves past local midnight between typing and saving; a unit test of the date-change handler.
- **Sources:** `apps/web/app/journal/page.tsx` (verified), `packages/core/src/streaks.ts` (verified, `dayKey`).
- **Baseline:** `[ ]` not handled: `apps/web/app/journal/page.tsx` has no date-change guard.
- **Arabic and RTL:** no direction-specific behavior; the issue is the date boundary.

### JRA-802 Unsaved writing and failed saves on the journal page

- **Parent / sub-features:** JRA-801, JRA-102.
- **What it does:** Text typed into the daily view exists only in the page's state until Save is pressed. A failed save gives no message.
- **Rules and edge cases:**
  - 1. Switching between the Studio, Daily and Weekly tabs keeps the text, because the state is held by the page and not by each tab. (`main` adds History and Study log tabs; those are main-only and not part of this entry's baseline.)
  - 2. Leaving the route, reloading or closing the tab discards the text. There is no autosave, no `beforeunload` warning and no local draft. The main-only document `docs/journal-history.md` (present at main 68c2538, absent at docs head 001cacf429b46026bbbd65e1d39731d27d6fb31a) says the same for the History tab: it adds no autosave or recovery copy.
  - 3. The save mutation defines `onSuccess` only. A 400 from validation, a network failure or a server error leaves the button enabled again and shows nothing, so the person may leave believing the entry was saved.
  - 4. The Studio's save path (`onSaveToJournal`) writes through the same route with no catch, so a failure there is silent as well.
  - 5. The "Saved" message disappears after 3 seconds, so a person who looks away cannot tell if the last save went through.
  - 6. Pressing Save twice quickly sends two requests. The second returns an update, so no extra XP is paid, but the Studio path can append its markdown twice if the first response is slow (JRA-604).
  - 7. A worry dump is the field most likely to be typed in distress and lost to a reload; the app gives it no extra protection.
- **Data:** a local draft would need browser storage, which the privacy entries in `../27-encryption-private-vault/` must cover before it ships.
- **API and events:** none new.
- **UI:** the daily view: error state, unsaved-changes marker and leave warning are all missing.
- **Repo placement:** `apps/web/app/journal/page.tsx` (`save`, `savedMsg`).
- **Dependencies:** JRA-102, JRA-604, QCP-004.
- **Acceptance:**
  - [ ] A failed save shows the server's reason and keeps the text.
  - [ ] Leaving with unsaved text asks first.
  - [ ] A draft kept locally is cleared on a successful save and never leaves the device.
- **Test plan:** a UI test that returns 400 and 500 from the save request and checks the message; a test that a reload restores or warns about the draft, depending on the chosen design.
- **Sources:** `apps/web/app/journal/page.tsx` (verified), `docs/journal-history.md` (read on main, present at 68c2538, absent at 001cacf429b46026bbbd65e1d39731d27d6fb31a; used only for the main-only remark in rule 2), `../17-capture/02-quick-capture.md` (verified).
- **Baseline:** `[ ]` not built: `apps/web/app/journal/page.tsx` has `onSuccess` and no `onError`.
- **Arabic and RTL:** an error line should be a catalog string and mirror with the page. Restored drafts must keep their paragraph directions.

### JRA-803 Links into the journal that land on the wrong tab

- **Parent / sub-features:** JRA-801, JRA-604.
- **What it does:** Several parts of the product tell a person to write in the journal and link to `/journal`. The page opens on the Metacognitive Studio, which has no field for a small win, a gratitude or a worry dump.
- **Rules and edge cases:**
  - 1. `viewMode` starts as `'metacognitive'`. A link to `/journal` always opens the Studio, and the person must pick the "Daily Entry" tab.
  - 2. The agenda item "Log a small win" (`kind: 'journal'`, `href: '/journal'`, shown as "Reflect" on the Next Up card) leads to the Studio, not to the small-wins box.
  - 3. The dashboard shortcut "Journal" in `widgets.tsx` has the same target.
  - 4. The weekly suggestion "Bank the wins" in `packages/core/src/weekly.ts` tells the person to write one journal sentence per active day. It has no link.
  - 5. The dopamine menu item "Write 3 lines about today in the journal" in `packages/core/src/habits.ts` has no link either.
  - 6. The manual coach steps in `packages/core/src/ai/manual.ts` say to write the three suggestions into today's entry and that they are "stored as the reflection for the week". Nothing stores them under that name; they would go into whichever field the person picks.
  - 7. The route takes no query parameter for a tab, so a deep link cannot select Daily.
- **Data:** none.
- **API and events:** none new; a tab query parameter on `/journal`.
- **UI:** the journal page's tab switcher and the dashboard agenda.
- **Repo placement:** `apps/web/app/journal/page.tsx`, `packages/core/src/agenda.ts`, `apps/web/src/components/dashboard/NextUpCard.tsx`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** JRA-204, JRA-604, JRN-001.
- **Acceptance:**
  - [ ] The agenda item opens the Daily Entry tab with the small-wins box focused.
  - [ ] A `tab` query parameter selects the view.
  - [ ] Text that says "stored as the reflection" matches where the text is stored.
- **Test plan:** a UI test that opens `/journal?tab=daily`; an agenda test for the href of the journal item.
- **Sources:** `apps/web/app/journal/page.tsx` (verified), `packages/core/src/agenda.ts` (verified), `apps/web/src/components/dashboard/NextUpCard.tsx` (verified), `apps/web/src/components/dashboard/widgets.tsx` (verified), `packages/core/src/weekly.ts` (verified), `packages/core/src/habits.ts` (verified), `packages/core/src/ai/manual.ts` (verified).
- **Baseline:** `[ ]` not built: `apps/web/app/journal/page.tsx` ignores any tab parameter.
- **Arabic and RTL:** the agenda title and the dopamine menu labels are English constants in core and need catalog entries.

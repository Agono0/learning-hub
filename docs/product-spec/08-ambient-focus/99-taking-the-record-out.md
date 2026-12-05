# 08.99 Ambient focus: taking the record out

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-session-record.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus/session-record.ts`, `packages/core/src/focus/session-history.ts`, `packages/core/src/habits.ts` and `apps/web/src/components/focus/SessionHistory.tsx`. Corrected 2026-12-02: three baselines denied that any export exists and one named a store that is not the record's, so each now names what is there. The record view is AMB-9100; notes on sessions are AMB-9500.

### AMB-9800 Exporting the record

- **Parent / sub-features:** child of AMB-9100, children AMB-9800.1 (the file), AMB-9800.2 (what is in it), AMB-9800.3 (limits)
- **What it does:** Gives a user their sessions as a plain text file they can keep.
- **Rules and edge cases:**
  - 1. The export is one plain text file holding the record's days, newest first, with each session's start, its length and its scene.
  - 2. The file is built on the device and handed to the device's own share, and the app never uploads it anywhere.
  - 3. A day with no sessions is left out, and the app never writes an empty day into the file.
  - 4. The file's first line names the app, the range it covers and the day it was made.
  - 5. The export carries no notes, no habits and no page's words, as AMB-9504 says.
  - 6. The app never cuts a long record short and never splits the export across several files.
  - 7. A user chooses the range before the file is made, from one day to the whole record, and the app offers no other choice.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record, export.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] One plain text file.
  - [ ] Built on the device.
  - [ ] Empty days left out.
  - [ ] First line names app, range and day.
  - [ ] Range chosen before the file.
- **Test plan:** unit (file contents for a range with an empty day), device check of the share.
- **Sources:** our design.
- **Baseline:** `[~]` The record is already exported, as a tab-separated text table: `exportHistoryTable` (`packages/core/src/focus/session-history.ts:140`) writes `EXPORT_FIELDS` (`:125`) oldest first, with a first line stating the ISO 8601 form and the device's time zone, and `SessionHistory.tsx:114-122` turns that string into a Blob and downloads it as `focus-sessions.txt` from the button at `:226`, on the focus page (`apps/web/app/focus/page.tsx:818` renders `FocusLifecycle`, which renders the history at `FocusLifecycle.tsx:934`). It is not a store: `apps/worker/src/study-room.ts` is the StudyRoom Durable Object for a live room's timer, presence and chat (`StudyRoom` at `:83`), not the record. Missing against this entry: a range chosen before the file is made, since the export writes every row the screen loaded; a day-by-day grouping; a first line naming the app, the range and the day; and newest-first order.
- **Arabic and RTL:** The file follows the user's language and the numbers are written in the user's digits.

### AMB-9801 A record exported in Arabic

- **Parent / sub-features:** child of AMB-9800, children AMB-9801.1 (direction), AMB-9801.2 (numbers), AMB-9801.3 (limits)
- **What it does:** Keeps an exported file readable when the user's language runs right to left.
- **Rules and edge cases:**
  - 1. A file exported by an Arabic reader is written right to left, with its dates and scene names in Arabic.
  - 2. Times are written as the app writes them on screen, and the app never converts them to a fixed zone for the file.
  - 3. The file's digits follow the user's setting, as the app's own screens do.
  - 4. A scene name that mixes Arabic and English is written as the scene's name stands, and the app never reorders its runs.
  - 5. The file's first line follows the same direction as the rest, and the app never writes one line in the other direction.
  - 6. Where the user's language is English, the file is written left to right and holds no direction marks.
  - 7. The app never writes a direction mark into the file, so a copy of it reads the same in any editor.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** export.
- **Dependencies:** AMB-9800.
- **Acceptance:**
  - [ ] Direction follows the user's language.
  - [ ] Times as on screen.
  - [ ] Digits follow the setting.
  - [ ] No direction marks.
  - [ ] One direction per file.
- **Test plan:** unit (export in both languages), read the file in a plain editor.
- **Sources:** our design.
- **Baseline:** `[~]` The file is written with ISO 8601 UTC timestamps, a fixed tab-separated column order and scene names as stored (`packages/core/src/focus/session-history.ts:140-165`), with no direction marks and no locale digits: rule 7 holds, and rules 1, 2 and 3 do not, since the file converts times to UTC rather than writing them as the screen shows them and keeps Latin digits. The button's own label is translated (`focus.history.export`, EN "Export as text", AR "تصدير كنص").
- **Arabic and RTL:** This entry is the direction case itself.

### AMB-9802 A record too long for one file

- **Parent / sub-features:** child of AMB-9800, children AMB-9802.1 (size), AMB-9802.2 (time), AMB-9802.3 (limits)
- **What it does:** Keeps a long export from failing on a phone when the record holds years of sessions.
- **Rules and edge cases:**
  - 1. The app builds the file a day at a time and never holds the whole record in memory at once.
  - 2. An export of a year's sessions finishes on a phone without the app closing, and the app says in one line that it is building the file.
  - 3. Where the record is longer than the device can write in one go, the app exports the range the user chose and never the rest.
  - 4. The app never truncates the file to make it smaller and never writes a partial day.
  - 5. The file's size is not shown to the user, and the app never warns about a large export.
  - 6. A second export started while the first is building is refused in one line, and the first carries on.
  - 7. Where the device's share is cancelled, the file is discarded and the record is untouched.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** export.
- **Dependencies:** AMB-9800.
- **Acceptance:**
  - [ ] Built a day at a time.
  - [ ] A year's export finishes on a phone.
  - [ ] No truncation.
  - [ ] Second export refused.
  - [ ] Cancel discards the file.
- **Test plan:** device check of a year's export, unit (second export while building).
- **Sources:** our design.
- **Baseline:** `[~]` The export is built in one pass from the rows the screen already holds (`apps/web/src/components/focus/SessionHistory.tsx:116`), so the whole record becomes one string in memory rather than being built a day at a time; nothing shows the file's size and nothing refuses a second export while the first is building. Nothing truncates the file and nothing is written to disk.
- **Arabic and RTL:** The line is translated.

### AMB-9803 What the export leaves out

- **Parent / sub-features:** child of AMB-9800, children AMB-9803.1 (notes), AMB-9803.2 (habits), AMB-9803.3 (limits)
- **What it does:** Keeps the file to sessions, so a user's words never leave the app through an export.
- **Rules and edge cases:**
  - 1. The file carries no note a user wrote, on the rule in AMB-9504.
  - 2. The file carries no habit, no habit's marks and no streak, since habits are a separate store.
  - 3. The file carries no page's words, no task and no account detail.
  - 4. The file names each session's scene by the scene's name and never by a path or a sound file's name.
  - 5. The app never includes a device name, a device id or an address in the file.
  - 6. The file carries no identifier that would let another service match the user to an account.
  - 7. Where a user asks for their words as well, the app points to the journal, which has its own export.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** export.
- **Dependencies:** AMB-9800.
- **Acceptance:**
  - [ ] No notes.
  - [ ] No habits or streaks.
  - [ ] No pages, tasks or account detail.
  - [ ] Scenes named, not pathed.
  - [ ] No device or account identifier.
- **Test plan:** unit (read the file's lines against the fields), check a record with a note and a habit.
- **Sources:** our design.
- **Baseline:** `[~]` `EXPORT_FIELDS` (`packages/core/src/focus/session-history.ts:125`) carries exactly seven facts - started_at, ended_at, planned_minutes, focused_seconds, pauses, scene, ended_early - so no note, habit, streak, task, account detail or identifier reaches the file, and the scene is written by name with tabs and newlines flattened (`:159`). Habit marks live in `packages/db/src/repos/habits.ts`, and `packages/core/src/habits.ts` holds habit rules only (`validateHabit`, `stackChainOrder`, `solidifying`), so the older line here named the wrong file. What is missing is rule 7's pointer to the journal's own export.
- **Arabic and RTL:** Direction follows the user's language.

### AMB-9804 What the export does not promise

- **Parent / sub-features:** child of AMB-9800, children AMB-9804.1 (no format), AMB-9804.2 (no import), AMB-9804.3 (limits)
- **What it does:** Keeps the export a text file and stops the app from promising a format it does not make.
- **Rules and edge cases:**
  - 1. The export is plain text and the app makes no spreadsheet, no archive and no image of the record.
  - 2. The app never imports a file back into the record, and no copy says the file can be brought back.
  - 3. The app never promises a format that another app will read, and the file's shape is the app's own.
  - 4. The app never stores the file and keeps no list of exports.
  - 5. The app never sends the file to the user by mail or message on its own, and the device's share decides where it goes.
  - 6. No copy calls the export a backup, since the record stays where it is and the file is a copy.
  - 7. The help states in one sentence that the export is a text file of sessions that the device shares.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-9800.
- **Acceptance:**
  - [ ] Text only.
  - [ ] No import.
  - [ ] No other app's format promised.
  - [ ] No stored file.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no import path and no stored export.
- **Sources:** our design.
- **Baseline:** `[~]` The file is plain text handed to the browser as a download (`SessionHistory.tsx:114-122`), never stored by the app and never sent anywhere by it, and no import path reads it back; there is no list of exports. The copy calls it an export, not a backup.
- **Arabic and RTL:** The sentence is translated.

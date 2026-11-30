# 72.2 The notes screen (AS BUILT)

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. File: `apps/web/app/notes/page.tsx` (498 lines). Nothing was run.

### EDX-103 The `/notes` screen

- **Status:** AS BUILT, with the gaps listed as rules 11 to 14.
- **Parent / sub-features:** EDX. Siblings: EDX-101, EDX-102. Children: none.
- **What it does:** A list of notes beside one open note. The note is edited as a title, a Markdown body, an optional supertag that fills a set of fields, and a Cornell layout when the supertag asks for one. Under it: a bullet list whose rows can be sent to a card miner, and a backlinks panel. Leaving with unsaved text is guarded by the session from EDX-102.
- **Rules and edge cases:**
  1. Deep link: `/notes?noteId=N` opens that note when `N` is one to twelve digits; anything else opens nothing (`page.tsx` lines 70 to 75). The quick switcher and page links land here.
  2. Selecting a note goes through `editor.select`, which bumps the session epoch, and clears any pending delete (lines 98 to 102).
  3. Creating a note posts `{ title: 'Untitled note' }` to `/api/notes`, then selects the new id (lines 103 to 112). A failure shows "Could not create note" as an alert (line 459).
  4. The session is created once with two callbacks: `navigate` (create a note for `new`, select for a note id) and `save` (`PATCH /api/notes/:id` with the whole `values`, then invalidate the notes list and that note) (lines 110 to 123).
  5. Typing goes through `editor.edit` for the title, the body, the supertag and the fields; the body setter accepts a function of the current text so the toolbar can wrap a selection (lines 124 to 136, 184 to 188).
  6. The loaded note feeds the session only when its id matches the open one, and the effect is keyed on the detail and the active id (lines 138 to 150). A stale detail therefore cannot overwrite a newer note.
  7. The title field takes focus once a baseline exists (lines 151 to 153).
  8. A supertag choice merges that template's fields under the current ones, so values already typed win (lines 175 to 178). The templates and the Cornell layout come from `@learning-hub/core/notes`, imported by subpath rather than the barrel, which the file notes keeps the AI and db graph out of the client bundle (line 14).
  9. The status line is a polite live region with four states: "Saving…", "Unsaved changes", "Saved", "No unsaved changes" (line 274).
  10. A save failure is an alert that keeps the text: "Save failed: … Your edits are still here. Use Save to retry." (lines 284 to 288).
  11. A newer saved copy is offered, not applied: an amber panel says the background copy was loaded, that unsaved edits were kept, that saving will overwrite without a server revision check, and a button dispatches `reload` to discard the edits (lines 289 to 300).
  12. Deletion is behind a confirm dialog. The `DELETE` request fires only from the dialog action, and the text names the note and warns that backlinks will disappear (lines 152 to 160, 468 to 498).
  13. Backlinks are clickable and navigate through `requestNavigation`, so the unsaved guard applies to them too (line 436).
  14. A bullet row can be sent to cards through the card miner sheet, which posts `{ noteId, bulletId, content, deckId, format }` to `/api/cards/bullet` (lines 161 to 174, 452 to 457).
  15. Gap: every string on this screen is an English literal. The screen does not call `createTranslator`, so it shows English under an Arabic locale, unlike the `/p` editor whose labels come from the catalogs.
  16. Gap: the save writes the whole note with no revision check, which the amber panel says out loud. Two tabs on the same note overwrite each other silently.
  17. Gap: the screen has no offline state. A failed load shows a retry and a create button (lines 255 to 265), and a failed save keeps the text, but nothing is queued.
- **Data:** `Note` (id, title, content, supertag, fields, status, deckId), `Bullet` (id, noteId, content, position, cardId), `Backlink` (fromNoteId, fromTitle, type, context) (lines 34 to 56). No migration of its own.
- **API and events:** `GET` list and detail through react-query keys in `lib/query-keys`; `POST /api/notes` (create), `PATCH /api/notes/:id` (save), `DELETE /api/notes/:id` (delete), `POST /api/cards/bullet` (bullet to card). No events emitted.
- **UI:** `/notes` (`apps/web/app/notes/page.tsx`); loading state is a skeleton panel (lines 265 to 270); error state is a callout with Retry and Create another note; the delete dialog and the unsaved dialog are the two modals on the screen.
- **Repo placement:** page `apps/web/app/notes/page.tsx`; session `lib/note-editor-session.ts` and `lib/use-note-editor-session.ts`; dialogs `components/notes/UnsavedNoteDialog.tsx` and `components/ui/alert-dialog`; card miner `components/CardMinerSheet`.
- **Dependencies:** EDX-101, EDX-102; `@learning-hub/core/notes` (`SUPERTAG_TEMPLATES`, `cornellLayout`); `lib/transport` (`apiGet`, `apiSend`).
- **Acceptance:**
  - [ ] `/notes?noteId=12` opens note 12; `/notes?noteId=abc` opens nothing.
  - [ ] Typing a title shows "Unsaved changes" and Save sends the whole note.
  - [ ] Choosing a supertag fills only the fields that are still empty.
  - [ ] Deleting a note sends no request until the dialog action is pressed.
  - [ ] A save failure keeps the typed text and shows the alert.
- **Test plan:** no test file covers this page. Add a UI test for the deep link, the status line and the delete confirm, and one for the unsaved dialog on a backlink click.
- **Sources:** `apps/web/app/notes/page.tsx` (read, whole file); `lib/note-editor-session.ts` and the hook (read).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** Arabic text renders correctly because every text field is a plain input or textarea with browser direction, and the body is Markdown rendered by the shared component. The screen itself has no direction logic and no translated strings (rule 15), so the chrome stays English and left to right. Numerals follow the browser, not the numeral preference from `IAB-103`.

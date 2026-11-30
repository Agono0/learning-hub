# Unsaved edits in Notes

Notes now tracks an in-memory editor session for the selected note. Title,
markdown, supertag and fields count toward Unsaved changes. Save shows Saving,
Saved or a retryable error without removing your edited text.

Selecting another note, following a backlink inside Notes, or choosing New note
while dirty opens Save and continue, Discard and continue, and Keep editing.
Save failure keeps you on the note. Save and continue moves only when the saved
snapshot matches the current editor contents. If you edit while a save is in
flight, those newer edits remain unsaved, and you stay on the note.

Discard means discarding this page's local edits, not undoing a save already in
flight. Such a save may still finish on the server after you leave. Its late
response cannot replace the next note's editor. Delete still has a separate
confirmation and targets the note whose deletion was requested.

Background detail refreshes do not overwrite dirty text. A differing saved
version shows a warning and an explicit Discard edits and load saved content
choice. Saving still uses the existing PATCH API without a server revision
check. It can overwrite concurrent edits from another device or tab. This is
not conflict-free editing, a lock, an optimistic revision check or a merge tool.

While dirty, Notes registers the browser's standard beforeunload warning for
reload/tab close. Browser support, mobile process termination and warning text
are outside the app's control. Global AppShell/client-side navigation outside
Notes is not intercepted. Save before leaving by another route.

There is no autosave or recovery copy in localStorage, IndexedDB or elsewhere.
Unsaved edits live only in the mounted page's memory and can still be lost if
you leave through an unguarded route or the process stops. There are no new
APIs, AI calls, background uploads or changes to sync, note storage or schema.

## Verification boundaries

Pure state tests cover matching responses, dirty equality, failed saves,
edit-during-save, explicit discard and late results after leaving/returning.
Browser tests use fixtures against the actual Notes page, capturing the exact
PATCH id and body, and exercise guards, retry, refresh and editor labels.
They do not prove live database durability or server concurrency prevention.
Existing note service/API/E2E checks cover those unchanged boundaries separately.

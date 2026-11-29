# 11.88 A comment someone edited

A comment is a record of what someone said, and editing it changes the record. These entries say what an edit may change and what a reader can still see.

### PRM-920 An edited comment keeps its first version

- **Parent / sub-features:** children PRM-921 (window), PRM-926 (record), PRM-929 (limits)
- **What it does:** An edit is stored as a new version, and the first version stays readable from the comment's history.
- **Rules and edge cases:**
  - 1. Each edit is a version with the editor, the time, and the text.
  - 2. The comment shows an edited mark with the time of the last edit, and no mark for an unedited comment.
  - 3. The history is available to anyone who can read the comment, since a reader needs to know what changed.
  - 4. A test asserts that the first version is readable after two edits.
  - 5. The history shows versions in time order and does not show a diff, since a diff is easy to misread.
  - 6. A deletion of the comment keeps the versions for the retention period (PRM-520).
  - 7. The limits say that a reader who read the first version keeps it, and the history is the product's own record.
- **Data:** the comment versions.
- **API and events:** the comment edited event.
- **UI:** The edited mark and the history.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-010, PRM-520, PRM-921.
- **Acceptance:**
  - [ ] Versions carry editor and time.
  - [ ] The edited mark appears only when edited.
  - [ ] The history is readable by readers.
  - [ ] The first version test exists.
  - [ ] No diff is shown.
  - [ ] Versions survive a deletion for retention.
  - [ ] The reader copy limit is stated.
- **Test plan:** a version test, a mark test, a history test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no comment version model.
- **Arabic and RTL:** The mark is Arabic and the text keeps its direction.

### PRM-921 A short window to edit without a mark

- **Parent / sub-features:** parent PRM-920
- **What it does:** An edit within two minutes of posting does not add the edited mark, since a typo fix is not a change of position.
- **Rules and edge cases:**
  - 1. The window is two minutes from posting, and the check uses the reference time (ENC-680).
  - 2. An edit inside the window replaces the first version and leaves no version history.
  - 3. An edit after the window creates a version and adds the mark.
  - 4. A test asserts that an edit inside the window leaves one version.
  - 5. The window applies once, so an edit at 90 seconds and another at 3 minutes produces two versions and a mark.
  - 6. The person sees no countdown, since a countdown would encourage rushing.
  - 7. The limits say that a person who edits quickly can still change meaning, and the window is a compromise.
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, ENC-680, PRM-520.
- **Acceptance:**
  - [ ] The window is two minutes.
  - [ ] Inside it there is no history.
  - [ ] After it there is a version and a mark.
  - [ ] The one version test exists.
  - [ ] The window applies once.
  - [ ] No countdown is shown.
  - [ ] The compromise limit is stated.
- **Test plan:** a window test, a second edit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** No user facing text beyond the help, which is Arabic.

### PRM-922 Editing a comment someone replied to

- **Parent / sub-features:** parent PRM-920
- **What it does:** A comment with replies can be edited, and the replies show a note that the parent changed.
- **Rules and edge cases:**
  - 1. The edit is allowed and the replies are not changed.
  - 2. Each reply shows one line saying the comment it answers was edited, with the time.
  - 3. The line does not say what changed, since the reply author can read the history.
  - 4. A test asserts that a reply shows the parent edited line.
  - 5. The reply author is not notified, since a notice per edit would be noise.
  - 6. A person can delete their own reply after the parent edit, per the comment deletion rule.
  - 7. The limits say that a reply may look inconsistent with an edited parent, and the product keeps both.
- **Data:** the edited flag on the parent.
- **API and events:** none.
- **UI:** The parent edited line on replies.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, PRM-520, PRM-614.
- **Acceptance:**
  - [ ] Editing a parent is allowed.
  - [ ] Replies carry a line with the time.
  - [ ] The line says nothing about content.
  - [ ] The line test exists.
  - [ ] No notice is sent.
  - [ ] Deleting a reply still works.
  - [ ] The inconsistency limit is stated.
- **Test plan:** a parent edit test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-923 Editing a comment that was quoted

- **Parent / sub-features:** parent PRM-920
- **What it does:** A quote of a comment keeps the text as it was when quoted, and the quote is not updated by a later edit.
- **Rules and edge cases:**
  - 1. The quote stores the text and the version it quoted.
  - 2. A later edit does not change the quote, since a quote records what was said.
  - 3. The quote shows the version time in one line, so a reader can tell it may be old.
  - 4. A test asserts that a quote keeps its text after the source is edited.
  - 5. The quoted person is told once if the source was edited after the quote, since the quote may now misrepresent them.
  - 6. A quote of a deleted comment keeps the text and shows the deletion, per the deletion rule.
  - 7. The limits say that a quote can carry an edited meaning, and the version line is the only sign.
- **Data:** the quote with its version.
- **API and events:** the quote stale event.
- **UI:** The version line on a quote.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, PRM-520, PRM-614.
- **Acceptance:**
  - [ ] The quote stores text and version.
  - [ ] Edits do not change it.
  - [ ] The version time is shown.
  - [ ] The unchanged quote test exists.
  - [ ] One notice to the quoted person.
  - [ ] A deleted source keeps the quote text.
  - [ ] The stale quote limit is stated.
- **Test plan:** a quote test, a notice test, a deletion test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The version line is Arabic.

### PRM-924 An edit by an admin to someone else's comment

- **Parent / sub-features:** parent PRM-920
- **What it does:** An admin can redact a comment and cannot rewrite it, since rewriting another person's words is a different act.
- **Rules and edge cases:**
  - 1. Redaction replaces part of the text with a marked placeholder and keeps the rest.
  - 2. The redaction is recorded with the admin, the time, and the reason line.
  - 3. The original text stays in the version history for admins only, and readers see the placeholder.
  - 4. A test asserts that an admin cannot replace the whole text with new words.
  - 5. The author is told once, with the reason line.
  - 6. A redaction can be reversed by an admin, and the reversal is a new version.
  - 7. The limits say that redaction leaves the original in the product's record, and the help says so plainly.
- **Data:** the redaction record.
- **API and events:** the comment redacted event.
- **UI:** The placeholder and the notice.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, PRM-040, PRM-420.
- **Acceptance:**
  - [ ] Redaction marks a placeholder.
  - [ ] It records admin, time and reason.
  - [ ] The original is admins only.
  - [ ] The rewrite refusal test exists.
  - [ ] The author gets one notice.
  - [ ] Reversal is a new version.
  - [ ] The kept original limit is stated.
- **Test plan:** a redaction test, a notice test, a reversal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The placeholder is Arabic.

### PRM-925 An edit on a locked thread

- **Parent / sub-features:** parent PRM-920
- **What it does:** A locked thread refuses edits, and the refusal names the lock rather than a permission.
- **Rules and edge cases:**
  - 1. A lock stops edits, deletions, and new comments on that thread.
  - 2. The refusal names the lock and the time it was applied.
  - 3. The lock is applied by the item's owner or an admin and is recorded.
  - 4. A test asserts that an edit on a locked thread is refused.
  - 5. The history of the thread stays readable, so a lock does not hide what was said.
  - 6. An unlock is allowed and is recorded, and it does not restore anything.
  - 7. The limits say that a lock is a permission state and not a cryptographic one, and an admin can always unlock.
- **Data:** the lock state.
- **API and events:** the thread locked event.
- **UI:** The lock refusal.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, PRM-520, PRM-040.
- **Acceptance:**
  - [ ] The lock stops three acts.
  - [ ] The refusal names the lock and time.
  - [ ] Only the owner or an admin locks.
  - [ ] The refusal test exists.
  - [ ] History stays readable.
  - [ ] Unlock is recorded.
  - [ ] The permission limit is stated.
- **Test plan:** a lock test, a history test, an unlock test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-926 What the record says about an edit

- **Parent / sub-features:** parent PRM-920
- **What it does:** The record holds the versions, the editor, and the times, and it never holds a diff or a summary.
- **Rules and edge cases:**
  - 1. The record has each version's text, editor, and time.
  - 2. It holds no diff and no summary, since a summary would be an interpretation.
  - 3. It is kept with the comment for the comment's life and then for the retention period.
  - 4. A test asserts that no diff field exists in the record.
  - 5. The record is readable by readers of the comment, per PRM-920.
  - 6. An admin's redaction reason is on the record and is visible to admins only.
  - 7. The limits say that the record shows what was written and not why it changed.
- **Data:** the version records.
- **API and events:** none.
- **UI:** The history view.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, PRM-924, PRM-420.
- **Acceptance:**
  - [ ] Each version has text, editor and time.
  - [ ] No diff or summary is stored.
  - [ ] Retention follows the comment.
  - [ ] The no diff test exists.
  - [ ] Readers can read it.
  - [ ] The reason is admins only.
  - [ ] The why limit is stated.
- **Test plan:** a record test, a retention test, a visibility test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The history view is Arabic.

### PRM-927 An edit that removes a mention

- **Parent / sub-features:** parent PRM-920
- **What it does:** Removing a mention in an edit does not withdraw the notice the mentioned person already got, and adding one sends a new notice.
- **Rules and edge cases:**
  - 1. The notice from the first version stands, since the person may have read it.
  - 2. An edit that adds a mention sends one notice to the new person.
  - 3. An edit that removes a mention sends nothing to the person removed.
  - 4. A test asserts that adding a mention in an edit sends one notice.
  - 5. A person mentioned twice across versions gets two notices at most, one per version.
  - 6. The mentioned person sees the current text when they open the comment, which may not contain their name.
  - 7. The limits say that a person can be mentioned and then unmentioned, and the notice is already sent.
- **Data:** the mentions per version.
- **API and events:** the mention noticed event.
- **UI:** The mention notice.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, PRM-614, PRM-520.
- **Acceptance:**
  - [ ] The first notice stands.
  - [ ] An added mention sends one notice.
  - [ ] A removed mention sends nothing.
  - [ ] The add test exists.
  - [ ] At most one notice per version.
  - [ ] The reader sees the current text.
  - [ ] The unmention limit is stated.
- **Test plan:** a mention test, a removal test, a notice count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-928 An edit to a comment on an archived workspace

- **Parent / sub-features:** parent PRM-920; children PRM-850
- **What it does:** An archived workspace refuses comment edits, and the comment shows as read only with its history available.
- **Rules and edge cases:**
  - 1. The edit is refused with the archived error, per PRM-850.
  - 2. The comment's history stays readable, so an archive does not hide what changed.
  - 3. A redaction is also refused, since it is a write.
  - 4. A test asserts that an edit is refused while archived.
  - 5. An unarchive allows edits again, and the first edit after it is a normal version.
  - 6. The edited mark stays as it was, so a reader sees the same marks as before the archive.
  - 7. The limits say that a comment may need a correction during an archive, and an unarchive is the route.
- **Data:** none new.
- **API and events:** none.
- **UI:** The read only state.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, PRM-850, PRM-924.
- **Acceptance:**
  - [ ] Edits are refused when archived.
  - [ ] History stays readable.
  - [ ] Redaction is refused too.
  - [ ] The refusal test exists.
  - [ ] Edits work after unarchive.
  - [ ] Marks are unchanged.
  - [ ] The correction route limit is stated.
- **Test plan:** an archive test, a history test, an unarchive test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The state is Arabic.

### PRM-929 What a comment edit cannot promise

- **Parent / sub-features:** parent PRM-920
- **What it does:** The limits are stated, because an edit looks like the words were always that way.
- **Rules and edge cases:**
  - 1. It cannot change what a reader already read, and a quote or a copy keeps the old text.
  - 2. It cannot hide the first version from readers, who can open the history.
  - 3. It cannot rewrite another person's comment, and an admin can only redact.
  - 4. It cannot withdraw a mention notice already sent.
  - 5. It cannot remove the original text that a redaction kept for admins.
  - 6. It cannot be done in a locked thread or an archived workspace.
  - 7. Nothing here weakens a permission check, and a conflict between a cleaner thread and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the comments help.
- **Repo placement:** `packages/core/src/permissions/comment.ts` (new).
- **Dependencies:** PRM-920, PRM-924, PRM-927.
- **Acceptance:**
  - [ ] The reader limit is stated.
  - [ ] The history limit is stated.
  - [ ] The rewrite limit is stated.
  - [ ] The mention limit is stated.
  - [ ] The redaction limit is stated.
  - [ ] The lock and archive limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

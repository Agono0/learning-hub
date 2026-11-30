# 11.64 Permissions while people edit at the same time

Live editing shows who else is in the document. These entries say what that presence reveals and what an editor may do to another person's work.

### PRM-680 Presence is a permission, not a side effect

- **Parent / sub-features:** children PRM-681 (names), PRM-684 (locks), PRM-689 (limits)
- **What it does:** Seeing who else is editing is a separate right, and a reader without it can edit without being listed.
- **Rules and edge cases:**
  - 1. The presence right is granted by the item's share at edit level, and a read only visitor is not listed.
  - 2. A person can hide their own presence while editing, and then others see the document as being edited by someone unnamed.
  - 3. Hiding presence does not hide their edits, which are attributed in the version history as usual.
  - 4. A person who hides presence still sees others, because the right is about being listed and not about seeing.
  - 5. The presence list is not stored, and it disappears when the last editor leaves.
  - 6. A test asserts that a hidden editor appears as unnamed and not as absent.
  - 7. A workspace policy can turn presence off for everyone, and the setting is named in the help.
- **Data:** the presence setting per person.
- **API and events:** none.
- **UI:** The presence list and the hide control.
- **Repo placement:** `packages/core/src/collab/presence.ts` (new).
- **Dependencies:** PRM-010, PRM-681, PRM-689.
- **Acceptance:**
  - [ ] The presence right follows edit level.
  - [ ] Hiding shows an unnamed editor.
  - [ ] Edits stay attributed.
  - [ ] A hidden editor still sees others.
  - [ ] Nothing is stored.
  - [ ] The unnamed test exists.
  - [ ] The workspace policy exists.
- **Test plan:** a presence matrix test, a hide test, a policy test.
- **Sources:** our design.
- **Baseline:** `[ ]` no collaborative editing exists.
- **Arabic and RTL:** The unnamed label is a short Arabic phrase.

### PRM-681 What a name in the presence list costs

- **Parent / sub-features:** parent PRM-680
- **What it does:** A name plus a cursor position tells a reader a lot, so the product limits what the presence channel carries.
- **Rules and edge cases:**
  - 1. The presence channel carries a display name, a colour, and a cursor position, and nothing else.
  - 2. It carries no account id, no address, and no role.
  - 3. Cursor positions are sent at most ten times per second per editor, so a keystroke pattern cannot be reconstructed from them.
  - 4. The display name is the one the person chose for the workspace, and a person with no chosen name appears as a short label.
  - 5. A test asserts that the presence message contains exactly three fields.
  - 6. The channel is scoped to the item, so an editor cannot see presence on an item they cannot open.
  - 7. The limits state that cursor movement still reveals roughly where a person is working.
- **Data:** none new.
- **API and events:** the presence message.
- **UI:** The name and colour in the list.
- **Repo placement:** `packages/core/src/collab/presence.ts` (new).
- **Dependencies:** PRM-680, PRM-689, PRM-010.
- **Acceptance:**
  - [ ] Three fields only.
  - [ ] No id, address or role.
  - [ ] Ten updates per second per editor.
  - [ ] The display name rule is stated.
  - [ ] The three field test exists.
  - [ ] The channel is item scoped.
  - [ ] The cursor limit is stated.
- **Test plan:** a message shape test, a rate test, a scope test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The short label is a short Arabic phrase.

### PRM-682 An editor who loses edit rights mid session

- **Parent / sub-features:** parent PRM-680; children PRM-270
- **What it does:** Losing edit rights takes effect within the cache window, and the person's unsaved work is offered as a copy rather than dropped.
- **Rules and edge cases:**
  - 1. The next permission check refuses the write, and the editor sees a message that their access changed.
  - 2. Their unsaved work is kept on their device as a local copy, and they are offered to copy it out.
  - 3. The work is not written to the item, and no partial change is applied.
  - 4. The copy is offered once and deleted after 24 hours if not taken.
  - 5. A test asserts that a revoked editor's change does not reach the item.
  - 6. The person is told the item name and the reason class, and not who changed their access.
  - 7. The presence list removes them on the same check, so others do not see a ghost editor.
- **Data:** the local copy of unsaved work.
- **API and events:** none.
- **UI:** The message and the copy action.
- **Repo placement:** `packages/core/src/collab/presence.ts` (new).
- **Dependencies:** PRM-270, PRM-680, PRM-460.
- **Acceptance:**
  - [ ] The next write is refused.
  - [ ] Unsaved work is kept locally.
  - [ ] Nothing partial is applied.
  - [ ] The copy expires in 24 hours.
  - [ ] The no write test exists.
  - [ ] The message names the item and class only.
  - [ ] Presence removes them.
- **Test plan:** a revocation test, a copy test, a presence test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The message is Arabic.

### PRM-683 Two editors on the same paragraph

- **Parent / sub-features:** parent PRM-680; children ENC-230
- **What it does:** Concurrent edits merge at the character level, and the merge is not a permission decision.
- **Rules and edge cases:**
  - 1. The merge is character level, and a conflicting insertion keeps both in a stated order.
  - 2. A deletion and an edit in the same range keeps the edit and records the deletion in the version history.
  - 3. A merge never silently drops a person's text, and a dropped range is listed in the session summary.
  - 4. A test asserts that two insertions at the same point both survive.
  - 5. The merge does not change permissions, and an editor who lost rights mid merge cannot commit the result.
  - 6. A person can see who changed a range by opening the version history, not from the merge itself.
  - 7. The session summary lists merges with both names, once per session.
- **Data:** the session summary.
- **API and events:** none.
- **UI:** The session summary.
- **Repo placement:** `packages/core/src/collab/merge.ts` (new).
- **Dependencies:** ENC-230, PRM-680, PRM-682.
- **Acceptance:**
  - [ ] Character level merge with a stated order.
  - [ ] An edit wins over a deletion in the same range.
  - [ ] Dropped ranges are listed.
  - [ ] The two insertion test exists.
  - [ ] Merge changes no permission.
  - [ ] History shows who changed a range.
  - [ ] The summary is once per session.
- **Test plan:** a merge test matrix, a summary test, a permission test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The summary is Arabic and names keep their own script.

### PRM-684 A soft lock while someone is typing

- **Parent / sub-features:** parent PRM-680
- **What it does:** A lock is advisory and short, and a person can take over after a stated idle time rather than being blocked indefinitely.
- **Rules and edge cases:**
  - 1. The lock covers a paragraph and lasts 30 seconds without activity.
  - 2. A second editor sees the paragraph marked as being edited and can type elsewhere.
  - 3. After 30 seconds of no activity the lock expires and the second editor can take over.
  - 4. Taking over does not remove the first editor's text, and the merge rules apply if both typed.
  - 5. A test asserts that a lock expires after 30 seconds and that a takeover keeps both texts.
  - 6. The lock is never enforced as a refusal, and the product does not offer a hard lock.
  - 7. The limits say that a hard lock would block work when a person walks away, which is why it does not exist.
- **Data:** the lock state, not persisted.
- **API and events:** none.
- **UI:** The paragraph mark.
- **Repo placement:** `packages/core/src/collab/presence.ts` (new).
- **Dependencies:** PRM-680, PRM-683, PRM-689.
- **Acceptance:**
  - [ ] The lock is 30 seconds of idle.
  - [ ] Others can type elsewhere.
  - [ ] It expires and allows takeover.
  - [ ] Takeover keeps both texts.
  - [ ] The expiry test exists.
  - [ ] No hard lock exists.
  - [ ] The reason is stated in the limits.
- **Test plan:** a lock expiry test, a takeover test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The paragraph mark is a short Arabic phrase.

### PRM-685 A comment during a live session

- **Parent / sub-features:** parent PRM-680; children PRM-520
- **What it does:** Comments need their own right, and an editor without it can edit but not comment.
- **Rules and edge cases:**
  - 1. Commenting is a separate right from editing, and the item's share can grant one without the other.
  - 2. A comment author is always named, and a hidden presence editor is still named on their comment.
  - 3. A comment cannot be resolved by a person who did not write it unless they have edit rights.
  - 4. A comment on a range that was deleted stays visible with the range marked as gone.
  - 5. A test asserts that an editor without the comment right sees comments and cannot write one.
  - 6. Mentioning a person in a comment notifies them only if they can read the item (PRM-520).
  - 7. The comment list is ordered by time and not by presence, so a departing editor's comments stay in place.
- **Data:** none new.
- **API and events:** none.
- **UI:** The comment list and the resolve action.
- **Repo placement:** `packages/core/src/collab/comments.ts` (new).
- **Dependencies:** PRM-520, PRM-680, PRM-010.
- **Acceptance:**
  - [ ] Commenting is a separate right.
  - [ ] Authors are always named.
  - [ ] Resolve needs edit rights unless it is your comment.
  - [ ] A deleted range keeps the comment.
  - [ ] The read only comment test exists.
  - [ ] Mentions respect item access.
  - [ ] Ordering is by time.
- **Test plan:** a comment right test, a resolve test, a mention test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The comment list is Arabic and names keep their own script.

### PRM-686 An editor whose device goes offline mid session

- **Parent / sub-features:** parent PRM-680; children ENC-371
- **What it does:** An offline editor keeps working locally, and their presence shows as away rather than as present.
- **Rules and edge cases:**
  - 1. Presence stops updating and the person is shown as away after 60 seconds without an update.
  - 2. Their local edits continue and are queued as a pending write.
  - 3. On reconnect the pending write merges with whatever changed, per PRM-683.
  - 4. The presence list never shows an offline person as present, because a stale name would mislead.
  - 5. A test asserts that the away state appears after 60 seconds.
  - 6. A person who reconnects after a long time gets the merge summary rather than a silent apply.
  - 7. The away state carries no last seen time, so it does not reveal when a person stopped working.
- **Data:** none new.
- **API and events:** none.
- **UI:** The away state.
- **Repo placement:** `packages/core/src/collab/presence.ts` (new).
- **Dependencies:** ENC-371, PRM-680, PRM-683.
- **Acceptance:**
  - [ ] Away after 60 seconds.
  - [ ] Local edits queue.
  - [ ] Reconnect merges.
  - [ ] No offline person shows as present.
  - [ ] The away timing test exists.
  - [ ] A long absence gives a summary.
  - [ ] No last seen time.
- **Test plan:** an away test, a reconnect test, a field check.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The away label is a short Arabic phrase.

### PRM-687 A live session on an encrypted item

- **Parent / sub-features:** parent PRM-680; children ENC-110
- **What it does:** Live editing of an encrypted item works only among people who can decrypt it, and presence carries no content.
- **Rules and edge cases:**
  - 1. The editing channel is encrypted with the item key, so a person without the key cannot join it.
  - 2. Presence messages are inside the encrypted channel, so the service sees that a session exists and not who is in it.
  - 3. The merge runs on the clients, and the service stores the result as one new version.
  - 4. A person who can read but not decrypt, such as one with a metadata only grant, sees the item as locked and not as being edited.
  - 5. A test asserts that a device without the item key cannot join the channel.
  - 6. The service records the session count and duration for capacity, and no participant list.
  - 7. The limits state that the service can see that a document is being edited at a given time.
- **Data:** none new.
- **API and events:** none.
- **UI:** The locked state for a reader without the key.
- **Repo placement:** `packages/core/src/collab/presence.ts` (new).
- **Dependencies:** ENC-110, PRM-680, PRM-689.
- **Acceptance:**
  - [ ] The channel uses the item key.
  - [ ] Presence is inside the channel.
  - [ ] Merging runs on clients.
  - [ ] A metadata only reader sees locked.
  - [ ] The no key test exists.
  - [ ] Only counts and duration are recorded.
  - [ ] The visibility limit is stated.
- **Test plan:** a key gate test, a metadata reader test, a capacity record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The locked label is a short Arabic phrase.

### PRM-688 The record of a live session

- **Parent / sub-features:** parent PRM-680; children PRM-040
- **What it does:** A session leaves a record of edits and merges, and not a record of who was watching.
- **Rules and edge cases:**
  - 1. The record has the session start and end, the count of participants, and the merge summary.
  - 2. It does not list participants, and the edit history names people per change instead.
  - 3. A person reading the record later sees who changed what, which is more useful than a list of who was present.
  - 4. The record is kept with the item's history and follows its retention.
  - 5. A test asserts that the record has no participant list field.
  - 6. A session with one participant still writes a record, so the history is continuous.
  - 7. The record is not in the audit log, because it is content history and not an access event.
- **Data:** the session record.
- **API and events:** none.
- **UI:** The session in the item history.
- **Repo placement:** `packages/core/src/collab/presence.ts` (new).
- **Dependencies:** PRM-040, PRM-680, PRM-683.
- **Acceptance:**
  - [ ] The record has start, end, count, summary.
  - [ ] No participant list.
  - [ ] The edit history names people.
  - [ ] Retention follows the item.
  - [ ] The no list test exists.
  - [ ] A single participant session writes one.
  - [ ] It stays out of the audit log.
- **Test plan:** a record shape test, a single participant test, an audit separation test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The history entry is Arabic.

### PRM-689 What live editing cannot promise

- **Parent / sub-features:** parent PRM-680
- **What it does:** The limits are stated, because live editing looks like a shared screen and is not.
- **Rules and edge cases:**
  - 1. It cannot hide that an item is being edited, even when presence is off, because the service sees a session.
  - 2. It cannot keep an editor from copying text they can read.
  - 3. It cannot stop a person taking over a paragraph after the idle time, and there is no hard lock.
  - 4. It cannot guarantee that a merge preserves intent, only that it preserves text.
  - 5. It cannot show presence to a reader without edit rights, so a read only visitor sees no names.
  - 6. It cannot make an encrypted session work for someone without the item key.
  - 7. Nothing here weakens a permission check, and a conflict between a richer presence feature and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the editing help.
- **Repo placement:** `packages/core/src/collab/presence.ts` (new).
- **Dependencies:** PRM-680, PRM-684, PRM-687.
- **Acceptance:**
  - [ ] The session visibility limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The takeover limit is stated.
  - [ ] The merge intent limit is stated.
  - [ ] The read only presence limit is stated.
  - [ ] The encrypted session limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

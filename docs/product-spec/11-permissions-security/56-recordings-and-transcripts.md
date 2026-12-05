# 11.56 Recordings and transcripts

A meeting can be recorded and transcribed. These entries say who may record, who may read the result, and what happens when one speaker wants their words gone.

### PRM-600 A recording belongs to the meeting

- **Parent / sub-features:** children PRM-601 (transcript), PRM-607 (clips), PRM-609 (limits)
- **What it does:** The recording and the transcript are attachments on the meeting item, so their access is the meeting's access and not a separate list.
- **Rules and edge cases:**
  - 1. The recording is an attachment with a scan state (PRM-590) and no separate share list.
  - 2. Access to the recording is resolved through the meeting item on every request.
  - 3. A person removed from the meeting loses the recording on their next request, and a person added later gets it.
  - 4. The recording does not inherit a link share that the meeting does not have, and a link share on the meeting covers the recording.
  - 5. A meeting moved to a private folder moves its recording with it.
  - 6. Deleting the meeting deletes the recording, and the deletion is recorded with the byte count.
  - 7. A test asserts that a share on the recording alone is refused, because there is no such share.
- **Data:** the recording as an attachment row.
- **API and events:** none.
- **UI:** The recording in the meeting item.
- **Repo placement:** `packages/core/src/meetings/recording.ts` (new).
- **Dependencies:** PRM-010, PRM-590, PRM-601.
- **Acceptance:**
  - [ ] The recording is an attachment.
  - [ ] Access resolves through the meeting.
  - [ ] Membership changes apply.
  - [ ] Link shares follow the meeting.
  - [ ] Moving the meeting moves the recording.
  - [ ] Deletion is recorded with bytes.
  - [ ] A separate share is refused, tested.
- **Test plan:** a membership change test, a move test, a separate share refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no meetings or recordings module exists.
- **Arabic and RTL:** The recording label is Arabic and the file name keeps its own script.

### PRM-601 A transcript is content, not metadata

- **Parent / sub-features:** parent PRM-600
- **What it does:** The transcript gets the same access as the recording and is never treated as searchable metadata that leaks past it.
- **Rules and edge cases:**
  - 1. The transcript is stored as content on the meeting item, with the same access resolution.
  - 2. It is not indexed into any index that is readable without meeting access (PRM-340).
  - 3. A person who can read the meeting can read the transcript, and a person who cannot sees no snippet in search results.
  - 4. A snippet in a search result is subject to the same check as opening the item, and a stale snippet is not shown after access is lost.
  - 5. The transcript carries a speaker label per segment, and the labels come from the meeting's attendee list.
  - 6. A speaker label is never resolved to a person outside the meeting's attendee list, even when the voice matches a contact.
  - 7. A test asserts that a transcript line is not returned in search to a person without meeting access.
- **Data:** the transcript content and segment labels.
- **API and events:** none.
- **UI:** The transcript under the recording.
- **Repo placement:** `packages/core/src/meetings/transcript.ts` (new).
- **Dependencies:** PRM-600, PRM-340, PRM-010.
- **Acceptance:**
  - [ ] The transcript is content.
  - [ ] No side index readable without access.
  - [ ] Access matches the meeting.
  - [ ] Snippets are checked and not stale.
  - [ ] Labels come from attendees.
  - [ ] No outside person is resolved.
  - [ ] The search leak test exists.
- **Test plan:** a search leak test, a stale snippet test, a label test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The transcript renders right to left and speaker names keep their own script.

### PRM-602 Who may start a recording

- **Parent / sub-features:** parent PRM-600
- **What it does:** Recording needs the meeting owner's setting and a notice to everyone present, and a guest cannot be recorded without the owner's decision.
- **Rules and edge cases:**
  - 1. The meeting owner chooses one of three settings: anyone may record, only the owner may record, nobody may record.
  - 2. A recording starts only after a notice to every participant, and the notice states that the transcript is created too.
  - 3. A participant who joins after the start sees the recording notice on join and can leave.
  - 4. A guest cannot start a recording under any setting.
  - 5. The notice is shown in the meeting and recorded with a timestamp in the meeting's event list.
  - 6. A person who cannot see the notice, such as a dial in participant with no screen, is recorded as not notified, and the owner is told.
  - 7. The setting is per meeting and a workspace default exists, and the meeting setting wins.
- **Data:** the recording setting and the notice record.
- **API and events:** the recording start event.
- **UI:** The notice and the setting control.
- **Repo placement:** `packages/core/src/meetings/recording.ts` (new).
- **Dependencies:** PRM-600, PRM-011, PRM-014.
- **Acceptance:**
  - [ ] Three settings exist and the meeting wins.
  - [ ] Recording needs the notice first.
  - [ ] A late joiner sees the notice.
  - [ ] Guests cannot start a recording.
  - [ ] The notice is timestamped in the event list.
  - [ ] An unnotified participant is recorded and the owner told.
  - [ ] The default exists.
- **Test plan:** a setting test per value, a late joiner test, an unnotified participant test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic and is shown in the meeting's reading direction.

### PRM-603 Retention of a recording

- **Parent / sub-features:** parent PRM-600
- **What it does:** A recording has a retention period chosen at creation, and the default is short rather than indefinite.
- **Rules and edge cases:**
  - 1. The default retention is 30 days, and the meeting owner can choose 7, 30, 90, or keep.
  - 2. The period is chosen when the recording starts and can be shortened later by the owner, never extended past the workspace maximum.
  - 3. A workspace maximum of 365 days applies, and a keep choice is capped by it.
  - 4. The deletion date is shown on the recording, and the person is warned 3 days before it.
  - 5. A legal hold (PRM-330) suspends deletion and the recording says it is held.
  - 6. Deleting a recording early is the owner's action and is recorded with the byte count.
  - 7. A test asserts that the deletion job removes the bytes and the transcript together, with no orphan transcript.
- **Data:** the retention period and the deletion date.
- **API and events:** the deletion job.
- **UI:** The deletion date and the warning.
- **Repo placement:** `packages/core/src/meetings/recording.ts` (new).
- **Dependencies:** PRM-600, PRM-330, PRM-120.
- **Acceptance:**
  - [ ] The default is 30 days.
  - [ ] Shortening is allowed and extension is capped.
  - [ ] The workspace maximum applies to keep.
  - [ ] The date is shown and warned 3 days ahead.
  - [ ] A hold suspends deletion.
  - [ ] Early deletion is recorded with bytes.
  - [ ] No orphan transcript, tested.
- **Test plan:** a retention boundary test, a hold test, an orphan test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The date is shown in Arabic digits with the month named in Arabic.

### PRM-604 A speaker asks for their words to be removed

- **Parent / sub-features:** parent PRM-600; children PRM-017
- **What it does:** A participant can ask the owner to remove their segments, and the removal is a redaction with a visible gap rather than a silent rewrite.
- **Rules and edge cases:**
  - 1. The request goes to the meeting owner and names the segments by time range.
  - 2. The owner can redact a range, which removes the audio and the transcript text for that range and leaves a gap marker.
  - 3. The gap marker says a segment was removed at the owner's decision and does not say who asked.
  - 4. A redaction does not change the meeting's retention period and does not delete the whole recording.
  - 5. The redaction is recorded in the audit log with the range and the actor.
  - 6. A person who is not the owner cannot redact, and a workspace admin can redact with a stated reason.
  - 7. A test asserts that a redacted range returns no audio bytes and no transcript text through any path, including export.
- **Data:** redaction ranges.
- **API and events:** the redaction event.
- **UI:** The gap marker and the request form.
- **Repo placement:** `packages/core/src/meetings/transcript.ts` (new).
- **Dependencies:** PRM-600, PRM-017, PRM-040.
- **Acceptance:**
  - [ ] The request names a range.
  - [ ] Redaction removes audio and text.
  - [ ] The marker does not name the requester.
  - [ ] Retention is unchanged.
  - [ ] The audit row has range and actor.
  - [ ] Admin redaction needs a reason.
  - [ ] The export path test exists.
- **Test plan:** a redaction test per path, an export test, a marker copy test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The gap marker is one Arabic sentence.

### PRM-605 Downloading a recording

- **Parent / sub-features:** parent PRM-600
- **What it does:** Download is a separate right from reading, and a workspace can turn it off for recordings only.
- **Rules and edge cases:**
  - 1. The workspace setting can allow or refuse download of recordings, independently of other files.
  - 2. When download is refused, the recording plays in the client and no download control appears.
  - 3. A refusal is stated when a person tries a direct link, with the reason.
  - 4. A person with export rights on the workspace can still export, and that export is audited (PRM-510).
  - 5. A downloaded recording carries no watermark by default, and the limits say the product cannot trace a downloaded copy.
  - 6. The transcript download follows the same setting as the recording, so a person cannot get the text while the audio is blocked.
  - 7. A test asserts that the direct file URL refuses when the setting is off, not only the button.
- **Data:** the download setting.
- **API and events:** none.
- **UI:** The control and the refusal message.
- **Repo placement:** `packages/core/src/meetings/recording.ts` (new).
- **Dependencies:** PRM-600, PRM-510, PRM-609.
- **Acceptance:**
  - [ ] The setting is separate from other files.
  - [ ] No control appears when refused.
  - [ ] A direct link is refused with a reason.
  - [ ] Export rights still work and are audited.
  - [ ] No watermark, and the limits say why.
  - [ ] The transcript follows the same setting.
  - [ ] The direct URL test exists.
- **Test plan:** a setting test, a direct URL test, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal message is one Arabic sentence.

### PRM-606 A transcript that was edited

- **Parent / sub-features:** parent PRM-600; children PRM-120
- **What it does:** The transcript can be corrected, and a correction keeps the machine version so a reader can tell what was said from what was typed.
- **Rules and edge cases:**
  - 1. A person with edit rights can correct a transcript line, and the machine version is kept as a version.
  - 2. A corrected line shows a marker that it was edited, and the marker is visible to every reader.
  - 3. The history shows the machine version and each correction with the actor and time.
  - 4. A correction never changes the audio, and the audio remains the record of what was said.
  - 5. A redacted range cannot be un-redacted by editing a line inside it.
  - 6. An edit to a line does not change the speaker label unless the person changes it explicitly, and that change is recorded.
  - 7. A test asserts that the machine version survives every edit and is readable from history.
- **Data:** transcript versions.
- **API and events:** the edit event.
- **UI:** The edited marker and the history view.
- **Repo placement:** `packages/core/src/meetings/transcript.ts` (new).
- **Dependencies:** PRM-120, PRM-600, PRM-604.
- **Acceptance:**
  - [ ] Corrections keep the machine version.
  - [ ] The marker is visible.
  - [ ] History has actor and time.
  - [ ] Audio is unchanged.
  - [ ] Redaction cannot be undone by editing.
  - [ ] Label changes are explicit and recorded.
  - [ ] The machine version test exists.
- **Test plan:** an edit test, a history test, a redaction interaction test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The edited marker is a short Arabic word and the history lines render right to left.

### PRM-607 A clip cut out of a recording

- **Parent / sub-features:** parent PRM-600
- **What it does:** A clip is a new file with its own shares, and it is labelled with the meeting it came from so a reader can find the source.
- **Rules and edge cases:**
  - 1. A clip is created by a person who can read the recording, and it is a new file in that person's workspace.
  - 2. The clip carries a source label with the meeting title and the time range, and the label is not editable.
  - 3. The clip does not carry the meeting's shares, and the creator chooses the clip's shares.
  - 4. A clip from a redacted range is refused, and the refusal names the range.
  - 5. The clip is scanned like any file (PRM-590) and is pending until the scan finishes.
  - 6. The source label does not grant access to the meeting, and a reader of the clip who lacks meeting access sees the title only.
  - 7. A test asserts that a reader of a clip cannot fetch the source recording through the label.
- **Data:** the source label on the clip.
- **API and events:** none.
- **UI:** The clip with its source label.
- **Repo placement:** `packages/core/src/meetings/recording.ts` (new).
- **Dependencies:** PRM-600, PRM-590, PRM-604.
- **Acceptance:**
  - [ ] Only a reader can create a clip.
  - [ ] The source label is fixed.
  - [ ] Shares are the creator's choice.
  - [ ] A redacted range is refused.
  - [ ] The clip is scanned.
  - [ ] The label grants nothing.
  - [ ] The fetch through label test exists.
- **Test plan:** a clip creation test, a redacted range test, a label access test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The source label is Arabic with the meeting title in its own script.

### PRM-608 A recording in a workspace that is being archived

- **Parent / sub-features:** parent PRM-600; children PRM-190
- **What it does:** Archiving a workspace freezes recordings, and their retention clock keeps running unless the archive says otherwise.
- **Rules and edge cases:**
  - 1. An archived workspace's recordings are read only, and playback is allowed for people who had access.
  - 2. The retention clock keeps running in an archive, so a 30 day recording still deletes.
  - 3. The archive screen states that recordings will delete on their dates, and offers to extend retention before archiving.
  - 4. An extension during archiving is an owner action and is recorded.
  - 5. A restore from archive brings recordings back with their remaining retention, not a fresh period.
  - 6. A test asserts that a recording deletes on schedule inside an archive.
  - 7. A recording held by a legal hold does not delete in an archive, and the archive screen shows the hold.
- **Data:** the remaining retention per recording.
- **API and events:** the archive and restore events.
- **UI:** The archive screen warning.
- **Repo placement:** `packages/core/src/meetings/recording.ts` (new).
- **Dependencies:** PRM-190, PRM-603, PRM-330.
- **Acceptance:**
  - [ ] Archived recordings are read only.
  - [ ] The clock keeps running.
  - [ ] The warning and the extend offer exist.
  - [ ] Extension is recorded.
  - [ ] Restore keeps the remaining period.
  - [ ] The in archive deletion test exists.
  - [ ] A held recording does not delete.
- **Test plan:** an archive deletion test, a restore test, a hold test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is one Arabic sentence with dates in Arabic digits.

### PRM-609 What a recording and transcript cannot promise

- **Parent / sub-features:** parent PRM-600
- **What it does:** The limits are stated, because people read a recording as a complete and neutral record.
- **Rules and edge cases:**
  - 1. A transcript is machine generated and can be wrong, and the audio is the record of what was said.
  - 2. A recording cannot cover what happened outside the meeting, such as a side conversation.
  - 3. It cannot stop a participant recording the meeting on their own device, and the notice is a notice, not a control.
  - 4. It cannot recall a downloaded copy or a clip already shared.
  - 5. It cannot prove that a speaker is who the label says, since labels come from the attendee list.
  - 6. It cannot remove a person's words from a copy someone else holds, which is why redaction leaves a gap marker.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient recording and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the meetings help.
- **Repo placement:** `packages/core/src/meetings/recording.ts` (new).
- **Dependencies:** PRM-600, PRM-602, PRM-604.
- **Acceptance:**
  - [ ] The machine transcript limit is stated.
  - [ ] The outside meeting limit is stated.
  - [ ] The own device limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The speaker identity limit is stated.
  - [ ] The redaction limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

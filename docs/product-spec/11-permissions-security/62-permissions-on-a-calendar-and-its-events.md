# 11.62 Permissions on a calendar and its events

A calendar is shared more casually than a folder. These entries say what a calendar share grants, what a private event hides, and how delegated access differs from a share.

### PRM-660 A calendar share has its own roles

- **Parent / sub-features:** children PRM-661 (private events), PRM-664 (delegation), PRM-669 (limits)
- **What it does:** A calendar share grants one of four roles, and none of them grants access to an event's attachments unless the item rules allow it.
- **Rules and edge cases:**
  - 1. The roles are free busy only, details, edit, and manage.
  - 2. Free busy only shows times and no titles, and it is the default for a share inside a workspace.
  - 3. Details shows titles, times, locations, and attendees, and no attachments and no notes.
  - 4. Edit allows creating and changing events, and it does not allow changing the calendar's shares.
  - 5. Manage adds share management and calendar deletion.
  - 6. An attachment on an event is reached through the item's own share, so a details reader without item access sees the attachment as unavailable.
  - 7. A test asserts that a free busy reader receives no title field in the response.
- **Data:** the calendar role per person.
- **API and events:** none.
- **UI:** The four role labels.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-010, PRM-661, PRM-664.
- **Acceptance:**
  - [ ] Four roles are defined.
  - [ ] Free busy is the workspace default.
  - [ ] Details excludes attachments and notes.
  - [ ] Edit excludes share management.
  - [ ] Manage includes deletion.
  - [ ] Attachments follow item rules.
  - [ ] The no title test exists.
- **Test plan:** a role matrix test, a response field test, an attachment test.
- **Sources:** our design.
- **Baseline:** `[ ]` no calendar module exists.
- **Arabic and RTL:** The role labels are short Arabic phrases.

### PRM-661 A private event on a shared calendar

- **Parent / sub-features:** parent PRM-660
- **What it does:** A private event shows its time as busy and nothing else, even to a details reader, and the owner still sees it in full.
- **Rules and edge cases:**
  - 1. A private event shows as busy to every reader without the event's own access, including a details reader of the calendar.
  - 2. The event's title is replaced by a private label, and the location and attendees are removed.
  - 3. The owner and anyone the event is shared with directly see it in full.
  - 4. A calendar manage role does not override privacy, and the refusal is the private label rather than an error.
  - 5. Making an event private after people saw it does not hide it from their history, and the help says so once.
  - 6. A test asserts that a private event's title is absent from a details reader's response.
  - 7. The private label is the same text for every reader, so it does not reveal who hid it or why.
- **Data:** the private flag on the event.
- **API and events:** none.
- **UI:** The private label.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-660, PRM-010, PRM-669.
- **Acceptance:**
  - [ ] Busy only for readers without event access.
  - [ ] Title, location and attendees are removed.
  - [ ] Direct shares see it in full.
  - [ ] Manage does not override.
  - [ ] The history point is stated once.
  - [ ] The title absence test exists.
  - [ ] The label is identical for everyone.
- **Test plan:** a private event test, a manage override test, a label copy test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The private label is one short Arabic phrase.

### PRM-662 An attendee who is outside the workspace

- **Parent / sub-features:** parent PRM-660; children PRM-110
- **What it does:** An external attendee sees the event and its details, and nothing else on the calendar.
- **Rules and edge cases:**
  - 1. The external attendee sees the event, its time, location, and the attendee list, and not the calendar around it.
  - 2. They cannot list the calendar or see other events, including events they were once invited to.
  - 3. Their access ends when the event ends plus the retention of the event, and a recurring event keeps it until the series ends.
  - 4. An external attendee cannot see attachments unless the attachment's own share allows it (PRM-020).
  - 5. A workspace policy can refuse external attendees, and the invite is refused at creation with the reason.
  - 6. A test asserts that an external attendee cannot list the calendar.
  - 7. The event shows the external attendee as external, so other attendees know.
- **Data:** the attendee record.
- **API and events:** none.
- **UI:** The external marker.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-110, PRM-660, PRM-020.
- **Acceptance:**
  - [ ] The event is visible and the calendar is not.
  - [ ] No listing and no other events.
  - [ ] Access ends with the event or the series.
  - [ ] Attachments follow their own share.
  - [ ] The policy refusal exists.
  - [ ] The no listing test exists.
  - [ ] The external marker is shown.
- **Test plan:** an attendee test, a listing test, a policy test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The external marker is a short Arabic phrase.

### PRM-663 Free busy across a workspace

- **Parent / sub-features:** parent PRM-660
- **What it does:** Anyone in a workspace can see when a colleague is busy, and the product states that this reveals working patterns.
- **Rules and edge cases:**
  - 1. Free busy is available to every workspace member for every member's calendar by default.
  - 2. A person can turn it off for themselves, and then colleagues see no busy blocks at all rather than a gap.
  - 3. The setting is per person and does not affect calendar shares they granted explicitly.
  - 4. Free busy returns blocks in 30 minute granularity, not exact start and end times.
  - 5. The setting screen states that free busy reveals working hours and that turning it off hides the blocks.
  - 6. A test asserts that the granularity is 30 minutes and that no title appears.
  - 7. A workspace policy can turn free busy off for everyone, and the policy class is named in the setting.
- **Data:** the free busy setting.
- **API and events:** none.
- **UI:** The setting and the policy class.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-660, PRM-100, PRM-669.
- **Acceptance:**
  - [ ] Free busy is on by default for members.
  - [ ] Turning it off hides all blocks.
  - [ ] Explicit shares are unaffected.
  - [ ] The granularity is 30 minutes.
  - [ ] The setting states the working pattern point.
  - [ ] The granularity and no title test exists.
  - [ ] The workspace policy exists.
- **Test plan:** a default test, an off test, a granularity test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The setting text is Arabic.

### PRM-664 Delegated calendar access is not a share

- **Parent / sub-features:** parent PRM-660
- **What it does:** A delegate acts as the person, and the delegation is time bounded, named in every action, and revocable.
- **Rules and edge cases:**
  - 1. A delegate can create and change events as the person, and every event records the delegate as the actor.
  - 2. The delegation is time bounded with a maximum of 90 days, and it expires without further action.
  - 3. The person can revoke a delegation at any time, and the revocation takes effect on the next request.
  - 4. A delegate cannot delegate further, and cannot change the calendar's shares.
  - 5. Every action by a delegate is shown to attendees as the person with a delegated marker, not as the delegate alone.
  - 6. A test asserts that a delegation cannot be extended past 90 days in one step.
  - 7. A delegate's own calendar shares do not apply to the person's calendar, and the reverse holds too.
- **Data:** the delegation record with its end date.
- **API and events:** the delegation events.
- **UI:** The delegated marker and the revocation action.
- **Repo placement:** `packages/core/src/calendar/delegation.ts` (new).
- **Dependencies:** PRM-660, PRM-010, PRM-460.
- **Acceptance:**
  - [ ] The delegate is recorded as the actor.
  - [ ] The maximum is 90 days and it expires.
  - [ ] Revocation is immediate on the next request.
  - [ ] No further delegation and no share changes.
  - [ ] The delegated marker is shown to attendees.
  - [ ] The 90 day test exists.
  - [ ] Shares do not cross between calendars.
- **Test plan:** a delegation test, an expiry test, a marker test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is a short Arabic phrase.

### PRM-665 An event that is also an item

- **Parent / sub-features:** parent PRM-660; children PRM-010
- **What it does:** An event with notes or attachments is an item too, and its item share and calendar share are both checked.
- **Rules and edge cases:**
  - 1. An event with notes or attachments is an item, and the item share is separate from the calendar role.
  - 2. Reading the notes needs the item share, and a details reader of the calendar sees the notes as unavailable.
  - 3. Creating an attachment on an event creates an item share for the event's attendees at read level, and the creator is told.
  - 4. Removing an attendee removes their item share for the event's attachments, and the removal is recorded.
  - 5. A test asserts that a calendar details reader without item share cannot read the notes.
  - 6. An event's item share never grants calendar access, so a person with the item share cannot list the calendar.
  - 7. The two share lists are shown separately on the event, so a person can see why they can read one and not the other.
- **Data:** the item share on the event.
- **API and events:** none.
- **UI:** The two share lists.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-010, PRM-660, PRM-020.
- **Acceptance:**
  - [ ] Notes and attachments make it an item.
  - [ ] Notes need the item share.
  - [ ] An attachment creates attendee item shares and the creator is told.
  - [ ] Removing an attendee removes the share and is recorded.
  - [ ] The notes refusal test exists.
  - [ ] Item share never grants calendar access.
  - [ ] The two lists are separate.
- **Test plan:** a notes test, an attendee removal test, a cross grant test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The two list headings are Arabic.

### PRM-666 A calendar that was shared and then unshared

- **Parent / sub-features:** parent PRM-660; children PRM-460
- **What it does:** Unsharing removes future access and leaves what a person already saw, and the product does not claim otherwise.
- **Rules and edge cases:**
  - 1. Unsharing removes the role and the person sees the calendar gone on the next request.
  - 2. Events already copied to their own calendar stay, because a copy is their data.
  - 3. The person is not notified of an unshare, matching the item removal rule (PRM-614).
  - 4. A recurring event they were invited to keeps their own copy of the occurrences they accepted.
  - 5. A test asserts that an unshared calendar cannot be listed by the person.
  - 6. The owner sees the unshare in the calendar's activity list with the time.
  - 7. A person who had manage and lost it keeps no ability to restore the share.
- **Data:** none new.
- **API and events:** the unshare event.
- **UI:** The calendar activity list.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-460, PRM-660, PRM-614.
- **Acceptance:**
  - [ ] Access ends on the next request.
  - [ ] Copied events stay.
  - [ ] No notification, matching PRM-614.
  - [ ] Accepted occurrences stay as copies.
  - [ ] The listing refusal test exists.
  - [ ] The unshare is in the activity list.
  - [ ] No restore ability remains.
- **Test plan:** an unshare test, a copy test, a listing test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The activity list is Arabic.

### PRM-667 A calendar in an archived workspace

- **Parent / sub-features:** parent PRM-660; children PRM-190
- **What it does:** An archived workspace's calendars are read only, and new invites are refused with a stated reason.
- **Rules and edge cases:**
  - 1. Calendars in an archived workspace are readable by the people who had access and cannot be edited.
  - 2. A new invite is refused with the archive reason, and an existing invite still delivers updates to attendees.
  - 3. Free busy stops being available for archived members, because they are no longer members.
  - 4. A restore makes the calendars editable again and keeps all shares.
  - 5. A test asserts that an edit in an archive is refused and that a restore allows it.
  - 6. The archive screen states that calendars are included and read only.
  - 7. A delegate whose delegation outlives the archive keeps read access and loses edit access.
- **Data:** none new.
- **API and events:** the archive and restore events.
- **UI:** The archive screen line.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-190, PRM-660, PRM-664.
- **Acceptance:**
  - [ ] Read only in the archive.
  - [ ] New invites are refused with the reason.
  - [ ] Free busy stops for archived members.
  - [ ] Restore keeps shares and allows edits.
  - [ ] The edit and restore test exists.
  - [ ] The archive screen line exists.
  - [ ] A delegate loses edit only.
- **Test plan:** an archive test, a restore test, a delegation test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The archive line is one Arabic sentence.

### PRM-668 The audit trail of calendar access

- **Parent / sub-features:** parent PRM-660; children PRM-040
- **What it does:** Calendar reads are not audited per event, and share changes and delegation actions are, which the limits explain.
- **Rules and edge cases:**
  - 1. A read of an event is not recorded per event, because the volume would bury the events that matter.
  - 2. Share changes, delegation changes, privacy changes, and deletions are recorded.
  - 3. A free busy query is not recorded, and the limits say why.
  - 4. An admin investigating a specific person can request a read report, which is generated from the last 30 days of access logs and is itself audited.
  - 5. The report names the person, the events, and the times, and it needs a reason from a fixed set.
  - 6. A test asserts that the read report is unavailable without a reason.
  - 7. The report is not available for free busy queries, because they are not logged.
- **Data:** the access log for the read report.
- **API and events:** the report request.
- **UI:** The report request screen.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-040, PRM-660, PRM-669.
- **Acceptance:**
  - [ ] Reads are not recorded per event.
  - [ ] Four kinds of change are recorded.
  - [ ] Free busy is not recorded, and the limits say why.
  - [ ] The read report exists for 30 days.
  - [ ] It needs a reason from a fixed set.
  - [ ] The no reason refusal test exists.
  - [ ] Free busy is excluded from the report.
- **Test plan:** an audit test, a report test, a reason test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The report screen is Arabic and times use Arabic digits.

### PRM-669 What calendar permissions cannot promise

- **Parent / sub-features:** parent PRM-660
- **What it does:** The limits are stated, because a calendar share is often treated as a casual thing with no consequences.
- **Rules and edge cases:**
  - 1. It cannot hide that a person is busy, when free busy is on for the workspace.
  - 2. It cannot keep a private event private once it was shared, since a person who saw it remembers it.
  - 3. It cannot stop an attendee from adding the event to a personal calendar outside the product.
  - 4. It cannot prove who attended, only who accepted.
  - 5. It cannot recall an invite already delivered to an external address.
  - 6. It cannot audit every read without turning the audit log into noise, which is why reads are reported on request instead.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient share and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the calendar help.
- **Repo placement:** `packages/core/src/calendar/share.ts` (new).
- **Dependencies:** PRM-660, PRM-663, PRM-668.
- **Acceptance:**
  - [ ] The free busy limit is stated.
  - [ ] The private event limit is stated.
  - [ ] The external copy limit is stated.
  - [ ] The attendance limit is stated.
  - [ ] The invite recall limit is stated.
  - [ ] The read audit limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

# 15.43 An announcement to all members

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the owner saying one thing to everyone in the workspace at once: a banner, an email, and a record. Members are ADX-001; notifications pass NTF-001's gate; the audit log is PRM-040. Platform-level announcements (like the DPA-003 version notice) are their own flows; this file is the workspace owner's voice, not ours.

Read in the tree before writing:

- NTF-001's delivery gate owns channels and precedence; an announcement rides it rather than inventing a parallel mail path.
- No announcement table exists at this reading; the row is `[ ]` new, migration number placeholder.
- The audit log (PRM-040) records who announced what, because a message to everyone is an act with an author.

### ANC-001 The owner writes an announcement; every member sees it as a banner until they dismiss it

- **Parent / sub-features:** root of 15.43. Children ANC-002 (the email option), ANC-003 (the record and the limits).
- **What it does:** Workspace settings offer announcements; the owner writes a title and a body; a banner shows for every member at the top of the app until dismissed, and at most one banner is live at a time.
- **Rules and edge cases:**
  - 1. The announcement is a title and a plain-text body with a stated cap, written in the workspace's language by the owner, because translation is the owner's job in their own workspace.
  - 2. One live announcement at a time: publishing a new one replaces the banner, and the previous one stays in the record (ANC-003), because stacked banners are how nobody reads anything.
  - 3. The banner dismisses per member, and dismissal never deletes the record; a member who dismissed can find the announcement in the workspace's notice list.
  - 4. The banner carries the author's name and the date, because an unsigned banner reads as the platform talking, and it is not.
  - 5. An announcement can carry an expiry date after which the banner stops showing, stated at writing time, because "maintenance Saturday" should not greet anyone in March.
  - 6. A test publishes and asserts the banner for every member with author and date.
  - 7. A test publishes a second announcement and asserts replacement with the first kept in the record.
  - 8. A test dismisses and asserts the per-member dismissal and the notice-list copy.
  - 9. A test sets an expiry and asserts the banner stops on the date.
- **Data:** `announcements(id, workspace_id, author_id, title, body, expires_at, created_at)` plus per-member dismissal rows (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/announcements`, `POST .../dismiss` (`new`). Events `announcement.published`.
- **UI:** the banner, the editor and the notice list.
- **Repo placement:** core `packages/core/src/admin/announcements.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001, NTF-001.
- **Acceptance:**
  - [ ] Title and capped plain body in the workspace's language.
  - [ ] One live banner; replacement keeps the record.
  - [ ] Per-member dismissal with a findable copy.
  - [ ] Author and date on the banner.
  - [ ] Optional expiry, honored.
- **Test plan:** a publish test; a replacement test; a dismissal test; an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no announcements exist.
- **Arabic and RTL:** The banner mirrors; owner text keeps its own direction.

### ANC-002 Email is an option per announcement, and it follows the mail rules

- **Parent / sub-features:** ANC-001. Children ANC-002.1 (the option), ANC-002.2 (who can be mailed).
- **What it does:** At publish, the owner can tick "also email this"; the mail goes through the platform's own path to every current member, with delivery states like any workspace mail.
- **Rules and edge cases:**
  - 1. Email is a per-announcement tick, off by default, because a banner is quiet and an inbox is not; the confirm says how many members will be mailed.
  - 2. The mail carries the title, the body, the author's name and the workspace's name, and a link to the app; it carries no one else's data, ever.
  - 3. Delivery states follow the workspace-mail rules (MLG-001's family): the announcement's record shows sent, delivered and bounced counts, because an owner who mails everyone deserves to know it landed.
  - 4. Members who joined after the publish get the banner on first sign-in but never the email retroactively, because retroactive mail is spam with a timestamp excuse.
  - 5. A member's own notification preferences (NTF-001's family) do not gate an owner announcement marked as emailed, and the settings say so, because the owner's voice to their own workspace is the point of the feature; marketing this is not.
  - 6. A test publishes with the tick and asserts the recipient set and the mail content.
  - 7. A test asserts delivery counts on the record.
  - 8. A test joins a member after publish and asserts banner-only.
- **Data:** the announcement row plus delivery state rows (`new`), migration number placeholder.
- **API and events:** part of ANC-001's routes. Events `announcement.emailed` with the recipient count.
- **UI:** the email tick with its count and the delivery states on the record.
- **Repo placement:** core `packages/core/src/admin/announcements.ts` (`new`), tests (`new`).
- **Dependencies:** ANC-001, NTF-001, MLG-001.
- **Acceptance:**
  - [ ] Per-announcement tick, off by default, count shown.
  - [ ] The mail carries only the announcement and the link.
  - [ ] Delivery states on the record.
  - [ ] No retroactive mail.
  - [ ] The preference interaction is stated.
- **Test plan:** a mail test; a delivery-count test; a late-join test.
- **Sources:** our design.
- **Baseline:** `[ ]` no announcement mail exists.
- **Arabic and RTL:** The mail is in the owner's written language; the chrome translates.

### ANC-003 Every announcement is on the record, and the feature never becomes a megaphone

- **Parent / sub-features:** ANC-001. Children ANC-003.1 (the record), ANC-003.2 (the limits).
- **What it does:** The workspace keeps its announcement history with author, dates and delivery states; a stated cadence limit keeps the feature a notice board, not a broadcast channel.
- **Rules and edge cases:**
  - 1. Every announcement writes an audit row (PRM-040) with author, time, the email tick and the recipient count, because a message to everyone is an act with an author and a size.
  - 2. The notice list keeps expired and replaced announcements with their dates, readable by members, because members deserve the workspace's paper trail too.
  - 3. A stated number of emailed announcements per rolling window is the limit, shown in the editor, because a workspace owner emailing daily is a spammer with a admin panel.
  - 4. Announcements never leave the workspace: no cross-workspace send, no automation trigger, no API broadcast, stated in the editor's footer.
  - 5. Editing a published announcement is a new publish with the old kept in history, because rewriting what people already read is gaslighting with good typography.
  - 6. A test publishes and edits and asserts the history keeps both versions.
  - 7. A test hits the cadence limit and asserts the named refusal.
  - 8. A test asserts no cross-workspace or automation path exists.
- **Data:** the announcement rows (ANC-001).
- **API and events:** part of ANC-001's routes. No new events.
- **UI:** the notice list and the editor footer.
- **Repo placement:** core `packages/core/src/admin/announcements.ts` (`new`), tests (`new`).
- **Dependencies:** ANC-001, ANC-002, PRM-040.
- **Acceptance:**
  - [ ] An audit row per announcement.
  - [ ] Members can read the history.
  - [ ] A stated emailed cadence limit, shown.
  - [ ] No path out of the workspace.
  - [ ] Edits are new publishes, history kept.
- **Test plan:** a history test; a cadence test; a no-megaphone test.
- **Sources:** our design.
- **Baseline:** `[ ]` no announcement record exists.
- **Arabic and RTL:** The list and footer are translated; dates use the locale's format.

# 04.41 Members directory and profiles

Who is in the workspace: the member list, profile fields, presence in pages, and privacy. Accounts and sign in belong to lane 11 and 13. This file owns what other members see and the directory surface.

Research: `../research/notion-inventory-04-sharing.md` (members and groups), `../research/anytype-inventory-03-collaboration-sharing.md` (member list and roles), `../research/appflowy-inventory-07-collaboration-sharing.md` (members). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- There is one user. No member list, profile or group exists.

### PGS-520 [ ] Member list

- **Parent / sub-features:** parent PGS-520. Children .1 columns, .2 filter, .3 paging.
- **What it does:** A directory lists members with role and status.
- **Rules and edge cases:**
  1. Columns are name, role, groups and last active day.
  2. Last active shows a day, not a time, and is hidden if the member turned it off.
  3. A search box matches name and group.
  4. The list loads 50 members per page.
  5. Roles filter: owner, admin, member and guest.
  6. Only admins see email addresses.
  7. Guests are listed in a separate tab.
  8. The list is available offline from the last sync.
- **Data:** uses lane 11 member tables.
- **API and events:** `GET /api/members?q=&role=`.
- **UI:** a directory table.
- **Repo placement:** `apps/web/src/components/members/Directory.tsx` (new).
- **Dependencies:** lane 11.
- **Acceptance:**
  - [ ] Emails are admin only.
  - [ ] Guests are separate.
  - [ ] 50 per page.
- **Test plan:** role view test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names keep script; the table mirrors.

### PGS-521 [ ] Profile fields

- **Parent / sub-features:** parent PGS-520. Children .1 fields, .2 visibility, .3 limits.
- **What it does:** A member sets a small profile.
- **Rules and edge cases:**
  1. Fields are display name, avatar, short bio up to 160 characters, time zone and pronouns, the last optional.
  2. Display name is 1 to 60 characters and may use any script.
  3. An avatar is an image up to 2 MB, cropped to a square, or a generated initial.
  4. Each field has a visibility: workspace or only me, except display name which is always visible to members.
  5. Changing the display name updates mentions everywhere without rewriting text.
  6. Profile changes are logged for admins as field names only.
  7. A profile can be cleared except the display name.
  8. Bio is plain text with no links.
- **Data:** `profiles(user_id, display_name, bio, timezone, pronouns, avatar_blob)`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/me/profile`; emits `profile.changed`.
- **UI:** a profile form.
- **Repo placement:** `apps/web/src/components/members/ProfileForm.tsx` (new).
- **Dependencies:** PGS-520.
- **Acceptance:**
  - [ ] Bio has no links.
  - [ ] Mentions update.
  - [ ] Visibility is per field.
- **Test plan:** field tests.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Initials for Arabic names use the first letter of the first name.

### PGS-522 [ ] Groups

- **Parent / sub-features:** parent PGS-520. Children .1 create, .2 members, .3 use.
- **What it does:** Members can be gathered into groups for sharing and mentions.
- **Rules and edge cases:**
  1. A group has a name of 1 to 60 characters and up to 500 members.
  2. Only admins create groups; group managers edit membership.
  3. A group can be used in share dialogs and mentions.
  4. Removing a member from a group removes group based access at once.
  5. A group is never shown to people outside the workspace.
  6. Nested groups are not supported.
  7. A deleted group leaves share rows as former group with a count.
  8. Group membership is visible to members unless the group is hidden.
- **Data:** `groups(id, workspace_id, name)` and `group_members`. New migration, number assigned at implementation.
- **API and events:** `POST /api/groups`.
- **UI:** a groups page.
- **Repo placement:** `apps/web/src/components/members/Groups.tsx` (new).
- **Dependencies:** PGS-520.
- **Acceptance:**
  - [ ] No nesting.
  - [ ] Removal ends access at once.
  - [ ] 500 members cap.
- **Test plan:** group access test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names keep script.

### PGS-523 [ ] Time zones and local time

- **Parent / sub-features:** parent PGS-520. Children .1 zone, .2 display, .3 working hours.
- **What it does:** Members can see each other's local time to avoid bad timing.
- **Rules and edge cases:**
  1. A member sets a time zone, defaulting to the device zone.
  2. The profile card shows the local time and a word such as morning or night.
  3. Working hours are optional, a start and end per weekday.
  4. A mention or review request outside working hours shows a quiet note to the sender, not a block.
  5. Working hours are visible only if the member allows.
  6. Zone changes update displays at once.
  7. Digests use the member zone and not the sender's.
  8. Time is shown in 12 or 24 hour format per locale.
- **Data:** `profiles.timezone`, `work_hours_json`.
- **API and events:** profile patch.
- **UI:** a local time line.
- **Repo placement:** `packages/core/src/members/local-time.ts` (new).
- **Dependencies:** PGS-521.
- **Acceptance:**
  - [ ] No blocking.
  - [ ] Visibility is opt in.
  - [ ] Digests use member zone.
- **Test plan:** zone tests.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Words for day parts are translated.

### PGS-524 [ ] Presence in a page

- **Parent / sub-features:** parent PGS-520. Children .1 avatars, .2 idle, .3 hide.
- **What it does:** Open pages show who else is there.
- **Rules and edge cases:**
  1. A stack of up to 5 avatars shows people on the page, then a count.
  2. A person idle for 2 minutes is dimmed.
  3. A person can hide their presence in settings and then does not see others either.
  4. Presence does not show what a person is typing.
  5. Presence shows nothing on public pages.
  6. Presence data is not stored after the session.
  7. A guest appears with a Guest label.
  8. Presence is announced to screen readers as a count, politely, at most once per 10 seconds.
- **Data:** ephemeral.
- **API and events:** channel `page:[id]`.
- **UI:** an avatar stack.
- **Repo placement:** `apps/web/src/components/pages/PagePresence.tsx` (new).
- **Dependencies:** PGS-520.
- **Acceptance:**
  - [ ] Hiding is mutual.
  - [ ] Nothing is stored.
  - [ ] Announcements throttled.
- **Test plan:** presence tests.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Stack overlaps toward the inline end.

### PGS-525 [ ] Directory privacy and removal

- **Parent / sub-features:** parent PGS-520. Children .1 leave, .2 remove, .3 export.
- **What it does:** Leaving or removal and data export are defined.
- **Rules and edge cases:**
  1. A member can leave a workspace; their pages follow PGS-452.
  2. Removal by an admin ends sessions within 60 seconds.
  3. A removed member's profile shows as former member.
  4. A member can export their own profile and activity as JSON.
  5. Admins cannot read a member's private profile fields.
  6. The directory never lists removed members.
  7. Audit logs keep names as of the time with an option to anonymize.
  8. Removal is confirmed with the count of owned pages.
- **Data:** none new.
- **API and events:** `DELETE /api/members/[id]`.
- **UI:** a confirm dialog.
- **Repo placement:** `apps/web/src/components/members/Remove.tsx` (new).
- **Dependencies:** PGS-520, PGS-452.
- **Acceptance:**
  - [ ] Sessions end within 60 seconds.
  - [ ] Private fields stay private.
  - [ ] Confirm shows page count.
- **Test plan:** removal test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog is translated.

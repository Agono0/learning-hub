# 15.103 A workspace announcement

Header: repo read at branch head `f04f3d43` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the notice a workspace admin posts to that workspace's own members: a maintenance heads-up, a policy change, a welcome note. Members and roles are 15/09's family; the audit record is PRM-040; the email mirror follows NTF-001's family. No platform-wide broadcast exists, because the platform has no cross-workspace voice to members (NDL-001's spirit, applied inward).

Read in the tree before writing:

- 15/09's family for membership and the admin role (PRM-003)

### ANN-001 A workspace admin can post a notice every member sees on next sign-in

- **Parent / sub-features:** 15/09's family.
- **What it does:** An admin writes a short notice with a title and a body; it appears once to each member of that workspace, inside the app, until dismissed.
- **Rules and edge cases:**
  - 1. The notice is workspace-scoped: it reaches that workspace's members and no one else, and the compose view names the workspace so a multi-workspace admin never posts to the wrong audience.
  - 2. One active notice per workspace; posting a new one replaces the old, and the old one stays in the record, because a stack of stale notices trains members to dismiss without reading.
  - 3. The notice shows who posted it and when, because an anonymous instruction from "the workspace" reads as a system message and gets trusted wrongly.
  - 4. Dismissal is per member and durable; a dismissed notice never returns unless it is replaced, and a member's dismissal survives the notice being edited, because an edit does not make it new.
  - 5. The compose view offers a plain body only, no links counted as endorsements, no images, because the notice is a statement, not a page (NDL-001's refusal, again: no surface becomes a directory).
  - 6. Every post and replacement is an audit-log entry (PRM-040), and an optional email mirror follows NTF-001's per-member preference.
  - 7. A test covers post, member visibility, replace and dismissal persistence.
- **Data:** a new migration `0105_workspace_announcements`: `workspaceAnnouncements` (id, workspaceId, authorUserId, title, body, replacedByAnnouncementId?, createdAt) and `announcementDismissals` (announcementId, userId, dismissedAt).
- **API and events:** `POST /api/workspaces/:id/announcements`, `POST /api/announcements/:id/dismiss`. Event `announcement.posted`.
- **UI:** the compose form in workspace settings (admins) and a dismissible notice bar for members.
- **Repo placement:** the route with workspace settings (`apps/web`, `new`), the bar with the shell, the migration with the others.
- **Dependencies:** 15/09's family; PRM-003; PRM-040; NTF-001's family.
- **Acceptance:**
  - [ ] Members see the notice once, the poster and time are shown, replacement retires the old notice, dismissal persists.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no announcement model exists.
- **Arabic and RTL:** the bar mirrors; the body renders the author's direction.

### ANN-002 The notice is never urgent-looking chrome it has not earned

- **Parent / sub-features:** ANN-001.
- **What it does:** The notice renders in one quiet style, with no red banners, modals or read-receipts, because an admin's notice is information, not an alarm.
- **Rules and edge cases:**
  - 1. The style never varies by content; a workspace that wants alarm uses its members' email through NTF-001's channels, stated here so the in-app bar keeps its meaning as "worth one read."
  - 2. There is no tracking of who read the notice, only dismissal, because a read-receipt on an announcement is surveillance the feature does not need (PRM-101's stance).
  - 3. A test covers the dismissal-only record.
- **Data:** none.
- **API and events:** none.
- **UI:** the quiet style.
- **Repo placement:** with ANN-001.
- **Dependencies:** ANN-001; PRM-101; NTF-001's family.
- **Acceptance:**
  - [ ] No read tracking exists; the style is uniform.
- **Test plan:** the record test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.

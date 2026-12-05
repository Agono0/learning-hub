# 15.103 Exporting the member list

Header: repo read at branch head `92b82456` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the roster as a file: an owner can download the member list for review, offboarding or record-keeping. The member surfaces are `10-managing-workspace-members.md`; the export job framework is `38-full-workspace-export.md` (ADX-004), and this is a single-table CSV through the same privacy rules, not a full export.

Read in the tree before writing:

- `packages/db/src/schema.ts` (`workspaceMembers`) for the roster columns

### MLX-001 An owner downloads the roster as a CSV with the columns a person can read on the screen

- **Parent / sub-features:** ADX-005. Children MLX-001.1 (the file), MLX-001.2 (the scope).
- **What it does:** One click on the members page produces a CSV of the roster: name, email, role, joined date, last active (MLA-001), and the deactivation state.
- **Rules and edge cases:**
  - 1. The export shows exactly what the requesting owner's screen shows: owners get the full roster; admins get it too because they see the same page; members never see the button, because a roster is not a member's document to take.
  - 2. The file carries no secrets and no auth state: no tokens, no password material, no session data, ever, because a CSV is a pasteboard and must be safe to email inside the org.
  - 3. Invited-not-joined rows appear with their invite state and invite date, because an offboarding review needs them.
  - 4. Guests appear in their own section of the file with the page or database they are guested to, because a guest list without context is useless.
  - 5. Deactivated members are included and marked, because the export's most common purpose is reviewing exactly them.
  - 6. The CSV respects the file-convention rules: UTF-8 with BOM for spreadsheet apps, one header row, dates in ISO, the download named with workspace and date.
  - 7. The download is logged in the audit log (PRM-040) with the requester, because a roster leaving the building is an event worth recording.
  - 8. A test asserts the file's columns match the member page's visible columns and no more.
- **Data:** none; reads `workspaceMembers` and the invite state.
- **API and events:** a synchronous CSV route for rosters under the size cap; larger rosters ride the export job (ADX-004). A `member_list.exported` audit event.
- **UI:** the button on the members page, owner and admin only.
- **Repo placement:** the route beside the usage export (`new` CSV route); the audit write with the other audit calls.
- **Dependencies:** ADX-005, ADX-004; MLA-001; PRM-040.
- **Acceptance:**
  - [ ] Owners and admins get exactly the visible columns; members get no button.
  - [ ] Invites, guests and deactivated rows are present and marked; the audit event fires.
- **Test plan:** a column-parity test; a permission test; an audit-write test.
- **Sources:** our design; the column set follows the member page contract.
- **Baseline:** [ ] verify the members page's visible column set before freezing the export columns.
- **Arabic and RTL:** the header row is English for tooling compatibility; the file opens correctly with Arabic names because of the BOM, and the audit line localizes.

### MLX-002 The export is a point-in-time list and says so in the file itself

- **Parent / sub-features:** MLX-001.
- **What it does:** The CSV's first line names the workspace and the export timestamp, so a stale roster in a folder is identifiable as stale.
- **Rules and edge cases:**
  - 1. The stamp line sits above the header as a comment row, because spreadsheet apps tolerate it and humans read it.
  - 2. The file makes no freshness promise beyond its stamp; nothing phones home or updates, because a CSV is a snapshot and should say only what it is.
  - 3. The audit log retains the export events per its own retention (PRM-040's family), so which snapshot left when stays answerable after the file is long gone.
- **Data:** none.
- **API and events:** none.
- **UI:** the stamp row in the file.
- **Repo placement:** the stamp in the CSV writer (`new`).
- **Dependencies:** MLX-001; PRM-040.
- **Acceptance:**
  - [ ] The stamp is present and human-readable.
- **Test plan:** a stamp-content test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the stamp renders the timestamp in the exporter's locale with the zone named.

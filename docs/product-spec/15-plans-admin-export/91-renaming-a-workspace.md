# 15.91 Renaming a workspace

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns changing the workspace's display name: where it propagates, what it never touches, and the record. Workspace facts are ENT-001's family; the invoice's seller block is BIL-002's family; the audit log is PRM-040's family.

Read in the tree before writing:

- The workspace name appears on documents, mails and member screens. Renaming is cosmetic in the data and loud in the world, so the file is mostly about where the new name shows up and where the old one stays.

### WSR-001 The owner renames the workspace in one act, and the new name shows on every live surface at once

- **Parent / sub-features:** root of 15.91. Children WSR-002 (documents and history), WSR-003 (the record and the limits).
- **What it does:** The owner edits the workspace name in settings; every live surface (member screens, the plan screen, future mails) uses the new name immediately.
- **Rules and edge cases:**
  - 1. The rename is one act with one save, no confirmation theater, because renaming is reversible by renaming back and ceremony is for irreversible things.
  - 2. Live surfaces read the name at render time, never from a copied snapshot, per the derive-never-store discipline, because a name copied into fifteen places is a name that is wrong in nine of them by Thursday.
  - 3. The name is plain text with a stated length cap and no formatting, because a workspace name with markup is a rendering injection vector wearing a friendly face.
  - 4. Members see the new name without any notification, per the mail discipline (MLG-001's family), because a company-wide mail about a rename is spam about furniture.
  - 5. A test renames and asserts the live surfaces read the new name.
- **Data:** `workspaces.name`; no new storage.
- **API and events:** the workspace settings write path. Event `workspace.renamed`.
- **UI:** the name field in workspace settings.
- **Repo placement:** the workspace service (`new`), tests (`new`).
- **Dependencies:** ENT-001, MLG-001.
- **Acceptance:**
  - [ ] One act, immediate propagation.
  - [ ] Rendered, never snapshotted.
  - [ ] No member mail.
- **Test plan:** a propagation test.
- **Sources:** our design.
- **Baseline:** `[ ]` rename behavior is unspecified.
- **Arabic and RTL:** The name renders in its own direction everywhere.

### WSR-002 Issued documents keep the name they were issued under, and future documents carry the new one

- **Parent / sub-features:** WSR-001. Children WSR-002.1 (the document rule), WSR-002.2 (the mail rules).
- **What it does:** Invoices, credit notes and exports already issued keep the old name as issued; anything issued after the rename carries the new name.
- **Rules and edge cases:**
  - 1. Issued documents never change, per the documents-are-history rule (BIL-002's family), because an invoice whose seller name mutates after issue is a document that proves nothing.
  - 2. If the rename reflects a legal-name change, the seller block's legal details are their own fields (BIL-002's family) with their own rules, and the settings state the difference, because a display rename and a legal entity change are different acts that share a text box only in bad products.
  - 3. Mails sent before the rename stay as sent, per the mail-is-history rule; mails sent after carry the new name, because mail is history too.
  - 4. The workspace's public pages (sites, form footers) pick up the new name on next render, per the publish propagation rules, because those are live surfaces, not documents.
  - 5. A test renames and asserts an old invoice keeps its name while a new one carries the new.
- **Data:** no new storage; documents keep their stored seller blocks.
- **API and events:** the document issue path.
- **UI:** the settings line distinguishing display name from legal details.
- **Repo placement:** the workspace service and the billing document path, tests (`new`).
- **Dependencies:** WSR-001, BIL-002.
- **Acceptance:**
  - [ ] Issued documents frozen.
  - [ ] Legal details are their own fields.
  - [ ] Live surfaces follow.
- **Test plan:** an old-new invoice test.
- **Sources:** our design.
- **Baseline:** `[ ]` no rename-document rules exist.
- **Arabic and RTL:** The settings line is translated.

### WSR-003 The rename is audited with old and new names, and the audit log is the only place both names meet

- **Parent / sub-features:** WSR-001. Children WSR-003.1 (the audit row), WSR-003.2 (no alias list).
- **What it does:** Each rename writes an audit row with the old and new names and the actor; the product keeps no "formerly known as" list anywhere else.
- **Rules and edge cases:**
  - 1. The audit row follows PRM-040's rules, because a workspace's identity history is exactly the class of fact the audit log exists for.
  - 2. No public alias or former-name display anywhere, because a "formerly" list is a liability surface (old brand, old legal name) that serves nobody who is not already in the audit log.
  - 3. Search over the workspace list matches the current name only, because matching stale names is a leak of the rename history into every search box.
  - 4. A test renames twice and asserts two audit rows and no former-name surface.
- **Data:** the audit rows.
- **API and events:** inside the rename path.
- **UI:** the audit view.
- **Repo placement:** the workspace service (`new`), tests (`new`).
- **Dependencies:** WSR-001, PRM-040.
- **Acceptance:**
  - [ ] Audited with both names.
  - [ ] No alias list.
  - [ ] Search matches current only.
- **Test plan:** a double-rename test.
- **Sources:** our design.
- **Baseline:** `[ ]` no rename audit exists.
- **Arabic and RTL:** The audit row is translated.

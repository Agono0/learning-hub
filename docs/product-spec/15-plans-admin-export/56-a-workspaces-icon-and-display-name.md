# 15.56 A workspace's icon and display name

**Status:** reachable - `packages/core/src/workspaces/identity.ts` exists and the import graph reaches it; `packages/core/tests/workspace-identity.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `14c057e9` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the smallest piece of workspace identity: the icon and display name members see in pickers, invites and mails. Workspace creation is `12-workspace-creation-and-defaults.md` (WCR-001's family); the slug is WCR-002; invitations are `14-invitations-and-joining.md` (INV-001's family); site branding is a different surface owned by SIT-004's family in folder 14.

Read in the tree before writing:

- WCR-001 creates a workspace with one owner and nothing else; the display name and icon are the first identity the workspace grows, and this file states their rules everywhere they appear.
- WCR-002 owns the slug; the display name is not the slug, changes freely, and this file keeps the two visibly separate so nobody edits one expecting the other.
- INV-001's invitation mails and INV-004's verified-domain rules govern what invites claim; the display name and icon ride those mails and obey their honesty rules.

### WIC-001 A workspace has a display name and an optional icon, owner-editable, shown wherever the workspace is named

- **Parent / sub-features:** root of 15.56. Children WIC-002 (the icon's rules), WIC-003 (what changing them does and does not touch).
- **What it does:** The owner sets the workspace's display name and uploads an optional icon; both appear in the workspace picker, on invitations, in workspace mails and on the admin console.
- **Rules and edge cases:**
  - 1. The display name is free text with a stated length bound, in any script, owner-editable at any time, because a workspace named at creation for a trial month should not wear that name forever.
  - 2. The display name is never the slug: the slug keeps WCR-002's rules (unique, changeable once), the name carries no uniqueness promise, and the settings screen shows the two as separate fields with a one-line note, because two workspaces may share a name and every confusion between name and address ends in the wrong room.
  - 3. Every place the workspace is named shows the display name: the picker, invitations (INV-001's family), workspace mails (MLG-001's family's templates), the admin console and the member list, because a workspace with two faces is a workspace people misname in support tickets.
  - 4. The icon is optional; without one, the workspace shows a stated generated mark from its name's first letters, per locale rules, because an empty square reads as broken, not minimal.
  - 5. Changing name or icon writes the audit view (PRM-040) with actor and time, because workspace identity is admin action like any other.
  - 6. A test sets name and icon and asserts every listed surface shows them.
  - 7. A test without an icon asserts the generated mark.
  - 8. A test asserts the slug is untouched by a name change.
- **Data:** `workspaces.display_name, workspaces.icon_id` (`new` columns), migration number placeholder; the icon rides the existing image/asset storage.
- **API and events:** the workspace-settings write path. Events `workspace.identity.changed`.
- **UI:** the workspace settings' identity section with the name and slug shown separately.
- **Repo placement:** core `packages/core/src/workspaces/identity.ts` (`new`), tests (`new`).
- **Dependencies:** WCR-001, WCR-002, INV-001, PRM-040.
- **Acceptance:**
  - [ ] A bounded free-text name, any script.
  - [ ] Name and slug are separate fields with a note.
  - [ ] One face everywhere the workspace is named.
  - [ ] A stated generated mark when iconless.
- **Test plan:** a surfaces test; a generated-mark test; a slug test.
- **Sources:** our design.
- **Baseline:** `[ ]` no display name or icon exists beyond the slug.
- **Arabic and RTL:** The name renders in its own direction everywhere; the generated mark picks letters per the name's script.

### WIC-002 The icon is a small square image, validated, with no animation and no text baked in

- **Parent / sub-features:** WIC-001. Children WIC-002.1 (the format rules), WIC-002.2 (the content rules).
- **What it does:** The icon is one uploaded image, cropped square, stored at stated sizes, rejected with reasons when it cannot serve.
- **Rules and edge cases:**
  - 1. The icon accepts stated image formats and a stated size bound, validated on upload with the reason shown, following the upload rules FUL-001's family states for form uploads, because an icon that uploads broken is a broken face everywhere at once.
  - 2. The image is cropped to a square by the owner in the upload flow, with the crop preview shown at the sizes it will actually render, because a logo that loses its letters to an automatic crop embarrasses its owner in every mail.
  - 3. Animated formats render as their first frame, stated at upload, because a blinking workspace face in a picker is a distraction the whole team did not choose.
  - 4. The icon is served through the ordinary asset path with the workspace's other images, and removing it restores the generated mark immediately, with the removal audited, because identity changes are admin actions (WIC-001 rule 5).
  - 5. The icon never appears on respondent-facing form pages: forms and published sites carry the site's own branding (SIT-004's family), because the workspace's face is internal, and showing it to respondents would make every form an ad for the tool.
  - 6. A test uploads each accepted format and asserts validation, crop and sizes.
  - 7. A test uploads an animation and asserts the first-frame rule with its note.
  - 8. A test removes the icon and asserts the generated mark returns, audited.
- **Data:** the icon asset and the `icon_id` column (WIC-001).
- **API and events:** the asset upload path. Events covered by `workspace.identity.changed`.
- **UI:** the upload flow with its crop preview.
- **Repo placement:** core `packages/core/src/workspaces/identity.ts` (`new`), `apps/flutter` settings (`existing`), tests (`new`).
- **Dependencies:** WIC-001, FUL-001, SIT-004.
- **Acceptance:**
  - [ ] Stated formats and bounds with reasons.
  - [ ] Owner-cropped square with real-size previews.
  - [ ] Animations render as first frames, stated.
  - [ ] Never on respondent-facing pages.
- **Test plan:** a format test; an animation test; a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no icon handling exists.
- **Arabic and RTL:** The upload labels are translated.

### WIC-003 Renaming reaches every surface at once, and nothing historical is rewritten

- **Parent / sub-features:** WIC-001. Children WIC-003.1 (the propagation), WIC-003.2 (the history rule).
- **What it does:** A name or icon change shows on every surface from the next render; past mails, past invitations and issued documents keep what they carried.
- **Rules and edge cases:**
  - 1. The change propagates to every live surface on its next render, because the name is read from one place, and a workspace whose picker and console disagree is a cache bug wearing an identity (the same one-source rule as WCR-003's defaults).
  - 2. Already-sent invitations and mails keep the name and icon they carried, per the ordinary rule that mail is history (MLG-001's family), because a mail that changes after sending is a mail nobody can trust.
  - 3. Issued invoices and other issued documents are untouched, per INR-002's byte-identical document rule: a workspace rename never re-dates a document.
  - 4. Members are not notified of a rename: the picker simply shows the new name, per ANC-001's discipline that announcements are deliberate, because a "we renamed the workspace" mail is noise with a sender.
  - 5. A test renames and asserts live surfaces agree and past artifacts are untouched.
  - 6. A test asserts no notification goes out.
- **Data:** none.
- **API and events:** none beyond WIC-001's change event.
- **UI:** none beyond WIC-001.
- **Repo placement:** core `packages/core/src/workspaces/identity.ts` (`new`), tests (`new`).
- **Dependencies:** WIC-001, INR-002, ANC-001, MLG-001.
- **Acceptance:**
  - [ ] One source, all surfaces agreeing.
  - [ ] Sent mail and issued documents are history.
  - [ ] No rename notifications.
- **Test plan:** a propagation test; a history test.
- **Sources:** our design.
- **Baseline:** `[ ]` no rename behavior exists.
- **Arabic and RTL:** No new strings beyond WIC-001.

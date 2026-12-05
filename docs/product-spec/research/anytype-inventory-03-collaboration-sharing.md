# Learning Hub research: Anytype chunk 3 — Collaboration, sharing, roles

Area: Anytype (docs-only). Self-contained; numbering starts at 1. Chunks 1-2 of this Anytype series covered objects/types/properties/links/templates and queries/collections/views/graph.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Anytype docs at doc.anytype.io (GitBook; no repo pin available). Each page's "Last updated" label is recorded where shown. [V]
- Terminology caution: the collaboration page mixes "space" and "Channel" (Channel Settings, Leave Channel), while other pages use "space"; the docs appear mid-rename. [V — both terms on the fetched pages; I — rename in progress, direction unstated]
- No source was inaccessible.
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch C1, 3 pages (collaboration, business/spaces, business/members): 00:57:29.331–00:57:29.913 (0.58 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Anytype documents

### 2.1 Sharing model (collaboration page, "Last updated 3 months ago")

- Sharing unit: whole spaces/channels only. Per-object permissions do not exist; every member can view everything in a space. The documented workaround for finer separation is a separate space. Public sharing of a single object to non-Anytype viewers goes through web publishing instead. [V]
- Trust model: the owner's device generates the space's encryption keys; data is encrypted before leaving the device; invitees receive keys directly from the inviter's device; Anytype's servers relay ciphertext only ("blind couriers"). [V]
- Invitation methods:
  - Invite link/QR: join requests require approval by default; optional auto-approval (warned against for sensitive spaces); optional "everyone can share this invite"; link reset voids a compromised link; pending requests sit in a Requests tab. [V]
  - Add members: pick from users already connected via other spaces. [V]
  - Joining: invite link opens the app, prompts login or Vault creation, shows the channel and granted role for acceptance; request-access links notify the owner, who approves or declines. [V]
- Roles: Viewer (read), Editor (edit and delete), Admin (manage members, shared sidebar pins), Owner (everything: invitation links, ownership transfer). Documented privilege table: object editing and chat participation from Editor up; space name/icon editing from Editor up; shared pins from Admin up; member management Admin (editors and viewers only) and Owner (all); invitation-link management and ownership change Owner only. [V]
- Editor seat limits: per-channel editor count is capped by the owner's plan (Free tier: a small number; Builder, Co-Creator, Ultra, Group memberships raise it); once full, new joiners enter as Viewers until a seat frees. [V]
- Offline collaboration: edits queue locally and sync on reconnection; chat messages appear locally and send on reconnection. [V]
- Leaving: past contributions remain after a member leaves; an owner must transfer ownership before leaving, or delete an empty channel; deleted channels are unrecoverable without a prior export. Export before ownership transfer is recommended (Settings > Integrations > Export Channel). [V]
- Members carry profiles (name, bio, picture), support `@` mentions, task assignment, chat/discussion participation, and direct channels from a profile click. [V]

### 2.2 Organization (business) spaces and members (both "Last updated 1 month ago")

- Admin Console manages organization spaces: Public (auto-includes every org member; default joiner permission Writer or Reader) or Private (owner/admin adds members; invisible to non-members). Visibility is fixed at creation. [V — business/spaces]
- Space creator gets Admin. Public spaces auto-add new org members; members can leave and rejoin. [V]
- Billing unit: anyone Writer or Admin in any space counts as a paid editor; read-only members are free. [V — business/spaces, business/members]
- Member invites: email invite with Member or Admin role; sign-in via the invited address, Google, SSO, or email code; invitations expire after 7 days; pending invitations can be resent or revoked and don't consume a seat. Cannot invite an email used in another organization or on another org's SSO domain. Invitation email volume is limited (lower during trial). [V — business/members]
- Revoking access signs the member out, blocks sign-in, and removes them from org spaces; the owner cannot be revoked; re-entry requires a fresh invite. [V — business/members]

## 3. Proposed Learning Hub design (proposal, not Anytype documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Space-scoped ACL: a single role per (member, space) from a fixed ladder (viewer < editor < admin < owner) with a privilege matrix; no per-object permissions, keeping the authorization check one lookup. [I — informed by 2.1]
- Invite link as a revocable token with mode flags (approval required / auto-approve / member-resharable) and a reset operation that invalidates prior tokens. [I — informed by 2.1]
- Key distribution: inviter's device encrypts the space key to the invitee's public key at accept time; servers never see plaintext keys. [I — informed by 2.1]
- Editor seat accounting as a per-space counter of roles >= editor, checked at join/role-change time, with downgrade-to-viewer as the overflow path. [I — informed by 2.1]
- Retained-contribution rule: membership removal deletes access, not authored content. [I — informed by 2.1]

## 4. Acceptance checks (proposed tests only)

- [ ] A Viewer cannot edit objects or chat; an Editor cannot manage invitation links; an Admin cannot manage an Owner or change ownership. (Tests 2.1)
- [ ] Resetting an invite link rejects joins via the old link. (Tests 2.1)
- [ ] With auto-approve off, a joiner stays pending until owner approval; with it on, joins immediately. (Tests 2.1)
- [ ] At the editor seat cap, a new joiner lands as Viewer. (Tests 2.1)
- [ ] An object cannot be shared to a subset of space members; sharing one object publicly produces a web-published page instead. (Tests 2.1)
- [ ] A removed member's past messages and documents remain in the space. (Tests 2.1)
- [ ] A public business space auto-adds a newly joined org member; a private space does not appear to them. (Tests 2.2)

## 5. Overlap with already delivered chunks

- Notion sharing chunk (512): Notion's permission model lives there; only the contrast point "Anytype shares whole spaces, Notion shares pages" is implicit, not restated.
- Obsidian publish chunk (123): web publishing is named here only as Anytype's single-object sharing route; mechanics belong to that chunk's product.
- Anytype chunks 1-2 (mine): spaces as containers introduced in chunk 1; this chunk adds membership, roles, and invitations.
- Wonderspace accounts chunk: separate product's account model; no overlap.

## 6. Source ledger (exact URLs)

Official Anytype docs:

1. https://doc.anytype.io/anytype/collaborate/collaboration
2. https://doc.anytype.io/anytype/anytype-for-business/spaces
3. https://doc.anytype.io/anytype/anytype-for-business/members

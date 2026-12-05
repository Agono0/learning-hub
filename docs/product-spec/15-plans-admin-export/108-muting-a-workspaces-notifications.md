# 15.108 Muting a workspace's notifications

Header: repo read at branch head `14b46f08` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the member's per-workspace volume knob: staying in the workspace while its notifications stop. The notification categories and channels are NTF-001's family (folder 13); membership is `14-invitations-and-joining.md`'s family; the security-critical kinds that never mute are NTF-001's own list (folder 11's immediate kinds: access revoked, role changed, new device sign-in).

Read in the tree before writing:

- NTF-001's category model (the mute composes with it; it never replaces it)

### PWM-001 A member can mute one workspace's routine notifications without leaving it

- **Parent / sub-features:** INV-001's family.
- **What it does:** On the member's own workspace settings, a mute switch silences that workspace's routine notifications - response digests, announcements (WAN-001), lapse reminders for others - while the member keeps full access.
- **Rules and edge cases:**
  - 1. The mute is per member, per workspace, and invisible to the owner and other members, because a mute the owner can see is a social signal the member never agreed to send (LPM-001's stance).
  - 2. The security kinds never mute: a role change, an access revocation, a new device sign-in and the member's own lapse warning (MXP-001) arrive on any channel they would normally use, because a mute that swallows "you lost access" or "your access ends Tuesday" is a lockout ambush.
  - 3. The mute composes with NTF-001's categories as an outer gate: a muted workspace sends nothing routine regardless of the member's category settings, and unmuting restores exactly those settings, because two interacting preference systems that fight are worse than one clear precedence.
  - 4. The mute is instant and quiet: no audit entry, no notice to anyone, because a personal volume knob is not a governance act.
  - 5. A workspace the member owns shows no mute switch for ownership-critical kinds (billing, plan warnings under 24's family); the switch states this exception, because an owner muting the plan's refusal warnings is a footgun with a invoice attached.
  - 6. A test covers the routine silence, the security pass-through, the unmute restore and the owner exception.
- **Data:** a new migration `0122_workspace_mutes`: `workspaceMutes` (workspaceId, userId, mutedAt).
- **API and events:** `PUT /api/workspaces/:id/mute` (self only); delivery checks the table in the notification center.
- **UI:** the mute switch in the member's workspace settings.
- **Repo placement:** the settings surface (`apps/web`, `edit`), the gate in `packages/core/src/notification-center/` (`edit`), the migration with the others.
- **Dependencies:** NTF-001's family; INV-001's family; MXP-001; 24's family; LPM-001.
- **Acceptance:**
  - [ ] Routine kinds silence; security kinds pass; unmute restores; the owner's critical kinds stay.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no per-workspace mute exists; preferences are global only.
- **Arabic and RTL:** the switch and its note localize and mirror.

### PWM-002 The muted state is visible where the member looks, so silence is never mysterious

- **Parent / sub-features:** PWM-001.
- **What it does:** The workspace switcher marks a muted workspace with a quiet icon, and the notification settings (NTF-001's screens) name the mute when a category seems on but a workspace is silent.
- **Rules and edge cases:**
  - 1. The mark is for the member alone, rendered from their own row, because the invisibility rule (PWM-001 rule 1) covers every other viewer.
  - 2. The notification-settings explanation reads "muted in this workspace" with a link to the switch, because a member debugging their own silence deserves the answer at the question, not three screens away.
  - 3. A test covers the mark and the explanation link.
- **Data:** none.
- **API and events:** none.
- **UI:** the switcher mark and the settings explanation.
- **Repo placement:** with PWM-001.
- **Dependencies:** PWM-001; NTF-001's family.
- **Acceptance:**
  - [ ] The mute is discoverable by its owner from both surfaces.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the mark needs no text; the explanation localizes.

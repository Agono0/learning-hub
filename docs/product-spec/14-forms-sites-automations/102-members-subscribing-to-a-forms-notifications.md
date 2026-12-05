# 14.102 Members subscribing to a form's notifications

Header: repo read at branch head `4194a16e` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns response notifications for people who are not the form's owner: any member with access can subscribe, per member and per form. The notification mechanics are FRS-003 in `03-form-publishing-and-responses.md`; the response inbox is FRS-002.

Read in the tree before writing:

- `packages/core/src/notification-center/` for the delivery path

### FSB-001 Any member who can see the inbox can subscribe to a form's response notices, with their own mode

- **Parent / sub-features:** FRS-003. Children FSB-001.1 (subscribing), FSB-001.2 (scope).
- **What it does:** A form's notification setting stops being owner-only: each member with access to the form's responses turns notices on or off for themselves, with their own digest-or-immediate choice.
- **Rules and edge cases:**
  - 1. Subscription requires access to the form's responses; a member who cannot open the inbox cannot subscribe, because the notice implies the access.
  - 2. Each subscriber picks their own mode (digest with an hour, or immediate) and their own channels, per FRS-003's mechanics; one member's choice never changes another's.
  - 3. The owner sees who is subscribed as a count, not a list with each member's mode, because a colleague's notification settings are their own.
  - 4. The body rules hold for every subscriber: form name and count, never answer text (FRS-003 rule 6).
  - 5. A member who loses form access is unsubscribed at once and told nothing, because the notice would reveal the form's activity to someone no longer cleared for it.
  - 6. The owner's own subscription is the same mechanism with no special powers; ownership grants the inbox, not a louder bell.
  - 7. A form with many subscribers fans out through the notification center as ordinary deliveries, and the log records each, so a missed alert is checkable per member (FRS-003 rule 7).
  - 8. A new member is not auto-subscribed; subscribing is an act, because a default subscription manufactures noise and unsubscribing is work we would have created.
  - 9. A guest with access to only the form (not the workspace) cannot subscribe; the subscription rides membership, because a notice stream to an outside address is a data-sharing decision of another order.
- **Data:** `form_notify_subscriptions(form_id, member_id, mode, hour, channels jsonb)` (`new`, migration placeholder 088).
- **API and events:** subscribe, unsubscribe and read-own routes (`new`); delivery events per FRS-003.
- **UI:** a Notify me control on the form's inbox view; the subscriber count on the owner's notify section.
- **Repo placement:** the subscription store and fan-out next to `packages/core/src/forms/notify.ts` (`new`); the control in the inbox screen.
- **Dependencies:** FRS-003; FRS-002 for the access check; the notification center.
- **Acceptance:**
  - [ ] Subscription follows inbox access; loss of access unsubscribes silently.
  - [ ] Modes and channels are per member; the owner sees a count.
  - [ ] No auto-subscription and no guest subscriptions.
- **Test plan:** an access-gated subscribe test; a silent-unsubscribe-on-access-loss test; a per-member mode test.
- **Sources:** our design; FRS-003 owns the delivery mechanics.
- **Baseline:** [ ] verify the inbox access check's location before gating the control.
- **Arabic and RTL:** the control and notices are localized; the digest hour renders in the member's own timezone, stated next to it.

### FSB-002 A member's subscription outlives neither the form nor the membership

- **Parent / sub-features:** FSB-001.
- **What it does:** Archiving or deleting a form, or leaving the workspace, ends its subscriptions with no leftovers.
- **Rules and edge cases:**
  - 1. An archived form (AFM-001) pauses its subscriptions and says so on the subscriber's settings row; unarchiving resumes them without anyone re-subscribing.
  - 2. A deleted form's subscription rows go with it, and the member's notification settings show no ghost entry.
  - 3. Leaving the workspace deletes the member's subscription rows, because a stored preference for a place you left is clutter with a privacy cost.
  - 4. The events and the log keep their historical records per the retention rules (RET-001's family); only the live subscription rows are removed.
- **Data:** lifecycle rules on the subscription rows (within migration placeholder 088).
- **API and events:** none new.
- **UI:** the paused state on archived forms.
- **Repo placement:** the lifecycle hooks in the form archive and delete paths (`new` calls).
- **Dependencies:** FSB-001; AFM-001; RET-001's family.
- **Acceptance:**
  - [ ] Archive pauses and resumes; delete and leave clean the rows.
  - [ ] History survives per retention rules.
- **Test plan:** an archive-pause test; a delete-cleanup test; a leave-cleanup test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the paused label is localized.

# 11.54 Sharing with a group whose members you cannot see

A share can name a group instead of people. These entries say what access that grants, what the sharer is shown, and what happens when the group changes.

### PRM-580 What a group share is

- **Parent / sub-features:** children PRM-581 (preview), PRM-583 (membership growth), PRM-589 (limits)
- **What it does:** A group share names the group as the principal, and access is resolved from membership at request time rather than frozen at share time.
- **Rules and edge cases:**
  - 1. The share row records the group id and the role, and no member rows, so a group of 400 people is one share.
  - 2. Access is resolved on every request from the group's current membership, not cached past the cache window (PRM-270).
  - 3. A person who joins the group after the share gets access on their next request, with no action by the sharer.
  - 4. A person who leaves the group loses access on their next request, and the share stays in place.
  - 5. A group share is refused when the group's owner is outside the workspace, because the workspace cannot vouch for membership.
  - 6. A group share and a person share for the same person both count, and the wider role wins.
  - 7. Deleting the group removes the share and records that the share was removed by deletion, not by a person.
- **Data:** a share row with a group principal.
- **API and events:** the share create call accepts a group id.
- **UI:** The share list shows the group name and role.
- **Repo placement:** `packages/core/src/share/index.ts` (extend).
- **Dependencies:** PRM-010, PRM-270, PRM-583.
- **Acceptance:**
  - [ ] The share row has a group id and no member rows.
  - [ ] Access resolves at request time.
  - [ ] A new member gets access without a new share.
  - [ ] A departing member loses access.
  - [ ] An outside owned group is refused.
  - [ ] The wider role wins.
  - [ ] Group deletion records its cause.
- **Test plan:** a membership change test on both sides, a role precedence test, a group deletion test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/share/index.ts` defines `lh-share/v1` for person and link shares only, with no group principal.
- **Arabic and RTL:** The role and the group name are shown as stored, with the group name in its own script.

### PRM-581 What the sharer sees before sharing with a group

- **Parent / sub-features:** parent PRM-580
- **What it does:** The sharer is told the member count and the group's owner, and is told plainly when the members cannot be listed.
- **Rules and edge cases:**
  - 1. The preview shows the group name, the owner, and the member count.
  - 2. When the sharer cannot enumerate members, the preview says so in one line and does not show a partial list.
  - 3. The preview never shows a member list that is filtered by the sharer's own permissions without saying it is filtered.
  - 4. The count is a number, and a count of zero blocks the share with a stated reason.
  - 5. The preview is shown before the share is created and the person must confirm it, because a group is not a named person.
  - 6. The confirmation text says that anyone who joins the group later will get access, in one sentence.
  - 7. The preview is not shown again on later shares to the same group unless the count changed by more than ten percent.
- **Data:** none new.
- **API and events:** a group preview call.
- **UI:** The preview panel and the confirmation.
- **Repo placement:** `apps/web/src/components/share/group-preview.tsx` (new).
- **Dependencies:** PRM-580, PRM-050, PRM-483.
- **Acceptance:**
  - [ ] Name, owner and count are shown.
  - [ ] The cannot list line exists.
  - [ ] A filtered list is labelled as filtered.
  - [ ] Zero blocks with a reason.
  - [ ] Confirmation is required.
  - [ ] The later joiners sentence is shown.
  - [ ] The re-preview threshold is applied.
- **Test plan:** a preview test per visibility case, a zero count test, a threshold test.
- **Sources:** our design.
- **Baseline:** `[ ]` no group share surface exists.
- **Arabic and RTL:** The preview labels are Arabic and the count uses Arabic digits.

### PRM-582 A group share where the sharer cannot see the members

- **Parent / sub-features:** parent PRM-580
- **What it does:** The share is allowed, with the count shown, and the sharer is recorded as having shared with a group they could not enumerate.
- **Rules and edge cases:**
  - 1. The share is allowed when the group is inside the workspace and the sharer has share rights on the item.
  - 2. The audit row records the group id, the member count at share time, and a flag that the sharer could not enumerate members.
  - 3. The item's share list shows the group with the count, so a later reader sees the same thing the sharer saw.
  - 4. The sharer can remove the share without seeing members, and removal takes effect on the next request per member.
  - 5. A person who cannot enumerate members cannot grant a role above the role they hold themselves.
  - 6. The flag is not a warning label on the item, and it appears only in the audit row and the share list detail.
  - 7. A workspace policy can require that group shares be approved, and then the share waits for approval (PRM-503).
- **Data:** the member count and the flag on the audit row.
- **API and events:** the audit event for a group share.
- **UI:** The share list detail line.
- **Repo placement:** `packages/core/src/share/group.ts` (new).
- **Dependencies:** PRM-580, PRM-040, PRM-503.
- **Acceptance:**
  - [ ] The share is allowed under the stated conditions.
  - [ ] The audit row has group id, count and flag.
  - [ ] The share list shows the count.
  - [ ] Removal works without enumeration.
  - [ ] No role above the sharer's own.
  - [ ] The flag stays out of the item view.
  - [ ] Approval policy is honored.
- **Test plan:** an audit row test, a role ceiling test, an approval policy test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The detail line is Arabic and the count uses Arabic digits.

### PRM-583 When the group grows after the share

- **Parent / sub-features:** parent PRM-580
- **What it does:** New members get access, and the sharer hears about a material change so the share does not drift unnoticed.
- **Rules and edge cases:**
  - 1. A membership increase takes effect on the next request for each new member, with no new share and no cache purge needed beyond the window.
  - 2. The sharer is notified when the count grows by more than ten percent or by more than five people, whichever comes first.
  - 3. The notification names the item, the group, the old and new counts, and one action to review the share.
  - 4. A count change below the threshold is not notified, and the current count is always visible in the share list.
  - 5. The notification is a normal notice class and is not sent as a security notice.
  - 6. A person who has left the workspace is not notified, and the notification goes to the item owner instead.
  - 7. Notification is at most once per item per group per day, with the counts merged.
- **Data:** the last notified count per share.
- **API and events:** the membership change event.
- **UI:** The notification and the share list count.
- **Repo placement:** `packages/core/src/share/group.ts` (new).
- **Dependencies:** PRM-580, PRM-581, PRM-405.
- **Acceptance:**
  - [ ] Growth takes effect without a new share.
  - [ ] The threshold is stated and applied.
  - [ ] The notification has the four parts.
  - [ ] Below threshold is silent but visible.
  - [ ] It is a normal notice class.
  - [ ] A departed sharer routes to the owner.
  - [ ] Daily merge is applied.
- **Test plan:** a threshold boundary test, a merge test, a departed sharer test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notification is Arabic with two counts in Arabic digits.

### PRM-584 Removing a group share without touching person shares

- **Parent / sub-features:** parent PRM-580
- **What it does:** Removing the group share removes only that grant, and a person who also has a direct share keeps it.
- **Rules and edge cases:**
  - 1. The removal deletes the group share row and nothing else.
  - 2. A person who also has a direct share keeps the direct share, and the confirmation says how many people keep access that way.
  - 3. The confirmation gives the number of people who will lose access and the number who keep it, both computed at confirmation time.
  - 4. The removal is one action and is not split into per member removals.
  - 5. The audit row records the group, the counts, and the person who removed it.
  - 6. A person who loses access sees the item gone from their list on the next request, with no notice to them.
  - 7. Removing a group share that does not exist returns a stated error and changes nothing.
- **Data:** the two counts on the confirmation.
- **API and events:** the share delete call accepts a group principal.
- **UI:** The confirmation with two counts.
- **Repo placement:** `packages/core/src/share/group.ts` (new).
- **Dependencies:** PRM-580, PRM-582, PRM-040.
- **Acceptance:**
  - [ ] Only the group row is deleted.
  - [ ] Direct shares survive.
  - [ ] Both counts are shown.
  - [ ] One action removes the share.
  - [ ] The audit row has group, counts and actor.
  - [ ] No notice to the people who lose access.
  - [ ] A missing share returns a stated error.
- **Test plan:** a mixed share removal test, a missing share test, a count accuracy test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic and both counts use Arabic digits.

### PRM-585 Groups that contain groups

- **Parent / sub-features:** parent PRM-580
- **What it does:** One level of nesting is expanded and deeper nesting is refused with a stated reason, so the count means something.
- **Rules and edge cases:**
  - 1. The resolver expands one level of nested groups and no more.
  - 2. A group nested two levels deep is refused at share time with the reason that nesting is limited to one level.
  - 3. The member count shown in the preview includes the one level expansion, and the preview says the count includes nested members.
  - 4. A cycle in nesting is detected and refused, and the resolver stops rather than recursing.
  - 5. The expansion happens in the same request path as the access check, with the same cache window.
  - 6. The limits state that deeper nesting is a deliberate gap and what it would cost to support it.
  - 7. A test asserts that a two level group never grants access.
- **Data:** the expansion depth constant.
- **API and events:** none.
- **UI:** The preview line about nested members.
- **Repo placement:** `packages/core/src/share/group-resolve.ts` (new).
- **Dependencies:** PRM-580, PRM-581, PRM-589.
- **Acceptance:**
  - [ ] One level only.
  - [ ] Deeper nesting is refused with the reason.
  - [ ] The count includes the expansion and says so.
  - [ ] Cycles are refused.
  - [ ] The same cache window applies.
  - [ ] The limits name the gap.
  - [ ] The two level test exists.
- **Test plan:** a nesting fixture test, a cycle test, a depth limit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The nested members line is one Arabic sentence.

### PRM-586 The audit trail of a group share

- **Parent / sub-features:** parent PRM-580; children PRM-040
- **What it does:** Every row names both the group and the person, so a reviewer can answer who had access and why.
- **Rules and edge cases:**
  - 1. An access row from a group share records the group id in a cause field and the person in the actor field.
  - 2. A person with two sources of access produces one row per source, not one merged row.
  - 3. The row records the group's member count at the time of the access, so a later review can tell whether the count changed.
  - 4. A reviewer filtering by person sees the group cause and can filter by group to see everyone.
  - 5. Rows are retained on the audit log's own schedule and are not shortened because the cause is a group.
  - 6. The audit export includes the cause field and the count.
  - 7. A group that was deleted still appears by id in old rows, with no name lookup, because names change.
- **Data:** the cause field and the count on access rows.
- **API and events:** the audit row shape.
- **UI:** The reviewer filters.
- **Repo placement:** `packages/core/src/permissions/audit-cause.ts` (new).
- **Dependencies:** PRM-040, PRM-580, PRM-582.
- **Acceptance:**
  - [ ] The cause field carries the group id.
  - [ ] Two sources produce two rows.
  - [ ] The count is on the row.
  - [ ] Both filters work.
  - [ ] Retention is unchanged.
  - [ ] The export includes cause and count.
  - [ ] Deleted groups resolve by id only.
- **Test plan:** a two source row test, a filter test, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` the audit log has no cause field.
- **Arabic and RTL:** The filter labels are Arabic and ids stay in Latin characters.

### PRM-587 A group whose owner has left

- **Parent / sub-features:** parent PRM-580; children PRM-013
- **What it does:** The share survives the owner's departure, and ownership moves rather than the share breaking silently.
- **Rules and edge cases:**
  - 1. When a group's owner leaves the workspace, ownership moves to the workspace owner and the shares stay.
  - 2. The new owner is notified with the count of shares that name the group.
  - 3. Until ownership moves, access from the group keeps working, because breaking access mid flight is worse than a stale owner.
  - 4. A group with no owner and no successor is frozen for new shares and keeps existing access, and the limits say so.
  - 5. The transfer is recorded in the audit log with the old and new owner.
  - 6. The person who inherits can remove the group shares without enumerating members (PRM-582).
  - 7. A test asserts that access is unchanged across the transfer.
- **Data:** the group owner field.
- **API and events:** the ownership transfer event.
- **UI:** The new owner's notification.
- **Repo placement:** `packages/core/src/share/group.ts` (new).
- **Dependencies:** PRM-013, PRM-580, PRM-589.
- **Acceptance:**
  - [ ] Ownership moves and shares stay.
  - [ ] The new owner is notified with a count.
  - [ ] Access works during the gap.
  - [ ] A frozen group is stated in the limits.
  - [ ] The transfer is audited.
  - [ ] The inheritor can remove shares.
  - [ ] The access unchanged test exists.
- **Test plan:** a departure fixture test, a frozen group test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notification is Arabic with the count in Arabic digits.

### PRM-588 A group share on a link

- **Parent / sub-features:** parent PRM-580; children PRM-020
- **What it does:** A link that grants access to a group's members is a link share, not a group share, and the two are never mixed.
- **Rules and edge cases:**
  - 1. A link share grants to anyone with the link, and the group is not involved.
  - 2. A share cannot be both a group share and a link share, and the API refuses a request that sets both.
  - 3. A person who arrives through a link and is also in the group gets the wider of the two, and the audit row records both causes.
  - 4. A link share cannot be limited to a group's members, because the link carries no identity.
  - 5. The share list shows the two kinds separately and never sums them into one count.
  - 6. Turning a group share into a link share is two actions: remove the group share, then create the link, and each is audited.
  - 7. A test asserts that removing a link does not touch a group share for the same item.
- **Data:** the share kind field.
- **API and events:** the share create call refuses both kinds.
- **UI:** The separate sections in the share list.
- **Repo placement:** `packages/core/src/share/index.ts` (extend).
- **Dependencies:** PRM-020, PRM-580, PRM-584.
- **Acceptance:**
  - [ ] A link is not a group share.
  - [ ] Both kinds together is refused.
  - [ ] The wider access wins and both causes are recorded.
  - [ ] A link cannot be limited to members.
  - [ ] The share list separates the kinds.
  - [ ] Conversion is two audited actions.
  - [ ] The removal independence test exists.
- **Test plan:** a both kinds refusal test, a conversion test, an independence test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/share/index.ts` has link shares only.
- **Arabic and RTL:** The two section headings are short Arabic phrases.

### PRM-589 What a group share cannot promise

- **Parent / sub-features:** parent PRM-580
- **What it does:** The limits are stated, because a group share is where people assume access matches the people they had in mind.
- **Rules and edge cases:**
  - 1. It cannot promise that members are the people the sharer imagined, since membership is the group owner's to change.
  - 2. It cannot show members the sharer may not enumerate, and the count is the most the product can offer.
  - 3. It cannot cover nesting deeper than one level, and that is a deliberate gap.
  - 4. It cannot prevent a member from copying content they can read, and no share rule changes that.
  - 5. It cannot revoke access on a device that is offline until that device reconnects and re-checks (PRM-270).
  - 6. It cannot replace a person share when the intent is one named person, and the preview says which kind is being created.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient group share and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the share help.
- **Repo placement:** `packages/core/src/share/group.ts` (new).
- **Dependencies:** PRM-580, PRM-585, PRM-582.
- **Acceptance:**
  - [ ] The membership limit is stated.
  - [ ] The enumeration limit is stated.
  - [ ] The nesting limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The offline revocation limit is stated.
  - [ ] The named person distinction is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a share help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

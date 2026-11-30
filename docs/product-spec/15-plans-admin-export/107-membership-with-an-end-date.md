# 15.107 Membership with an end date

Header: repo read at branch head `815a5467` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns access that lapses on its own: a member, typically a contractor or a visiting teacher, whose membership ends at a stated date without anyone remembering to remove them. Inviting is `14-invitations-and-joining.md` (INV-001's family); removal and its keep-their-work rule are `04-admin-and-workspace-controls.md` (ADX-003); the audit record is PRM-040.

Read in the tree before writing:

- ADX-003 (the lapse must land exactly like a removal)

### MXP-001 An invite or a membership can carry an end date, stated to both sides

- **Parent / sub-features:** INV-001's family.
- **What it does:** The owner sets an optional end date at invite time or later on the member's row; the member sees the date in their own workspace settings, and at the date the membership ends with the same effect as ADX-003's removal.
- **Rules and edge cases:**
  - 1. The date is on the invitation itself, so the person accepts access that ends knowing it ends, because discovering a lapse by being locked out mid-work is how trust in the workspace dies.
  - 2. Both sides get one warning before the date (NTF-001's family): the member a stated number of days before, the owner the same day, because a lapse that surprises the owner strands work they thought was staffed.
  - 3. Extending is one edit on the member's row, recorded; shortening is allowed and warns the member, because cutting access quietly is the ambush again in the other direction.
  - 4. The lapse is ADX-003's removal exactly: their pages and work are kept under the same rule, their tokens die with it (95's family), and the audit entry names the cause as the end date, not a person, because "removed by the date everyone agreed to" is a kinder and truer record than "removed."
  - 5. A lapsed member who returns returns by a new invite (INV-001), with their old work intact under ADX-003's archive rule, because identity survives and access must be re-earned by someone's explicit act.
  - 6. An owner's membership cannot carry an end date while they are the last owner (ADX-004's rule), stated so the two rules never collide silently.
  - 7. A test covers the warning pair, the lapse's equivalence to removal, the extension record and the last-owner refusal.
- **Data:** `workspaceMembers` gains `endsAt` in a new migration `0120_membership_end_dates`.
- **API and events:** the invite and member-row paths carry the field; events `member.lapse.warned`, `member.lapsed`.
- **UI:** the date on the invite form and member row; the member's own settings line.
- **Repo placement:** the member surfaces (`apps/web`, `edit`), the lapse sweep as a daily job (`packages/core/src/`, `new`), the migration with the others.
- **Dependencies:** INV-001's family; ADX-003; ADX-004; PRM-040; NTF-001's family; 95's family.
- **Acceptance:**
  - [ ] Both sides are warned; the lapse equals removal; extension is recorded; the last owner cannot carry a date.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no end-date field exists on memberships.
- **Arabic and RTL:** the dates use the reader's locale; the notices mirror.

### MXP-002 The member list shows the clock, so lapses are managed, not discovered

- **Parent / sub-features:** MXP-001.
- **What it does:** The member list (ADX-001) shows each end date and sorts soonest-lapsing memberships into view, with a filter for them.
- **Rules and edge cases:**
  - 1. The date shows in the member's locale format, because a lapse date misread across date conventions is an access incident made of typography.
  - 2. The list never hides lapsed members retroactively: a lapsed membership leaves the list and stays in the audit log, so the list reads as now and the log reads as history (PRM-040's split).
  - 3. A test covers the sort, the filter and the locale format.
- **Data:** none.
- **API and events:** none.
- **UI:** the date column and the filter.
- **Repo placement:** with ADX-001's list (`edit`).
- **Dependencies:** MXP-001; ADX-001; PRM-040.
- **Acceptance:**
  - [ ] End dates are visible, sortable and filterable.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the column localizes.

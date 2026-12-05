# 11.53 Aggregates that cannot identify a person

**Status:** reachable - `packages/core/src/review.ts` exists and the import graph reaches it; `packages/core/tests/review.test.ts` imports it; not driven in a browser.

A count is data. These entries keep dashboards and reports from becoming a way to see one person's activity.

### PRM-570 The smallest group a number may describe

- **Parent / sub-features:** children PRM-571 (suppression), PRM-572 (drill down), PRM-573 (exports), PRM-579 (limits)
- **What it does:** Any number that describes people is shown only when the group is at least five people, and the rule is applied at query time.
- **Rules and edge cases:**
  - 1. A group of fewer than five people shows as not enough people, with no number and no placeholder that implies a count.
  - 2. The threshold applies to every people counting surface: activity, access review, storage by person, and search by author.
  - 3. Item counts are not people counts, so an item count of one is fine when the item is visible to the reader anyway.
  - 4. A number that a person can subtract from a total to derive a small group is suppressed too, which is why the total is also hidden when one group is hidden.
  - 5. The threshold is a constant in code and is not configurable per workspace, because a lower threshold is a re-identification tool.
  - 6. The rule runs in the query layer, not in the view, so an export and the screen agree.
  - 7. A test asserts the threshold for each surface with a fixture of four people and a fixture of five.
- **Data:** a threshold constant and a query layer that applies it.
- **API and events:** the API returns a suppressed marker, not a zero.
- **UI:** The not enough people state.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-050, PRM-571, PRM-573.
- **Acceptance:**
  - [ ] The five person threshold is enforced.
  - [ ] No number or misleading placeholder appears.
  - [ ] All four surfaces apply it.
  - [ ] Item counts are not affected.
  - [ ] Subtraction is blocked by hiding the total too.
  - [ ] The rule runs in the query layer.
  - [ ] The two fixture tests exist.
- **Test plan:** a threshold test per surface, a subtraction test.
- **Sources:** our design.
- **Baseline:** `[ ]` no aggregate threshold exists.
- **Arabic and RTL:** The suppressed state is one Arabic phrase and carries no digit.

### PRM-571 Suppression that cannot be undone by filtering

- **Parent / sub-features:** parent PRM-570
- **What it does:** Filtering a dashboard cannot narrow a suppressed group back into view, because the threshold is applied after every filter.
- **Rules and edge cases:**
  - 1. The threshold is applied to the result of the filters, so a narrower filter can only make suppression more likely.
  - 2. A filter that would produce a group under five shows the suppressed state rather than the group.
  - 3. Combining two filters does not bypass the rule, and the query layer applies it once at the end.
  - 4. A saved filter stores the filter, never a cached number, so a saved view cannot hold a number from when the group was larger.
  - 5. A person cannot request a number by asking support, and the support view applies the same threshold.
  - 6. The suppression reason is shown as a short line, so a person does not file a bug about a missing number.
  - 7. A test applies a sequence of narrowing filters and asserts the number disappears at the right point.
- **Data:** none new.
- **API and events:** the suppressed marker on filtered results.
- **UI:** The short reason line.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-570, PRM-380, PRM-150.
- **Acceptance:**
  - [ ] The threshold applies after filters.
  - [ ] Narrowing shows suppression.
  - [ ] Combined filters do not bypass it.
  - [ ] Saved filters store no numbers.
  - [ ] Support applies the same rule.
  - [ ] The reason line exists.
  - [ ] The narrowing sequence test exists.
- **Test plan:** a filter sequence test, a saved filter test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason line is one Arabic sentence with no digit.

### PRM-572 Drilling down from a number

- **Parent / sub-features:** parent PRM-570
- **What it does:** A person can open the list behind a number only when they can already see every person in it, so a number never grants a view.
- **Rules and edge cases:**
  - 1. The drill down link appears only when the reader can see every person in the group through their own permissions.
  - 2. When the reader can see some but not all, the link is absent and the number stays a number.
  - 3. The drill down never lists people the reader cannot see, and it never shows a count of hidden people.
  - 4. A drill down from an access review row lists the members the reader can see, and the row states the group size only when it is above the threshold.
  - 5. A person with the audit read permission sees rows, not people counts, so the threshold does not apply to the audit log.
  - 6. The drill down is a normal list query with the same permission checks as the list itself, so no separate path exists.
  - 7. A test asserts the link's absence for a reader with partial visibility.
- **Data:** none new.
- **API and events:** the list endpoint behind the link.
- **UI:** The drill down link and its absence.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-570, PRM-080, PRM-100.
- **Acceptance:**
  - [ ] The link needs full visibility.
  - [ ] Partial visibility means no link.
  - [ ] No hidden people counts appear.
  - [ ] The review row behaves as stated.
  - [ ] The audit log is exempt and explained.
  - [ ] The link uses the normal list query.
  - [ ] The partial visibility test exists.
- **Test plan:** a visibility test per reader kind, a review row test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The link label is a short Arabic phrase.

### PRM-573 Aggregates in exports

- **Parent / sub-features:** parent PRM-570
- **What it does:** An export carries the same suppression as the screen, and a suppressed cell says so in words rather than being blank.
- **Rules and edge cases:**
  - 1. The export applies the threshold with the same query layer, so a screen and a file cannot disagree.
  - 2. A suppressed cell contains the words not enough people, not a zero, an empty cell, or a dash.
  - 3. A column where every group is suppressed is omitted from the export, with a note in the header.
  - 4. The export never includes the underlying rows for a suppressed group.
  - 5. A person who needs a row level export needs the audit read permission, which is a different product surface with its own rules.
  - 6. The export notes the threshold value in the header, so a reader knows what the words mean.
  - 7. A test compares the screen and the export for a fixture with one group of four and one of five.
- **Data:** none new.
- **API and events:** the export endpoint.
- **UI:** The export action.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-570, PRM-100.
- **Acceptance:**
  - [ ] The same query layer is used.
  - [ ] Suppressed cells say the words.
  - [ ] An all suppressed column is omitted with a note.
  - [ ] No underlying rows appear.
  - [ ] Row level needs the audit permission.
  - [ ] The header names the threshold.
  - [ ] The comparison test exists.
- **Test plan:** an export fixture test, a column omission test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The words in a suppressed cell are Arabic in an Arabic export and English in an English one.

### PRM-574 Time based aggregates

- **Parent / sub-features:** parent PRM-570
- **What it does:** A time series follows the same threshold per bucket, and a spike of one person does not show as a bar.
- **Rules and edge cases:**
  - 1. Each bucket in a time series applies the threshold, so a day with three active people shows as suppressed.
  - 2. A series where some buckets are suppressed still draws, with gaps that say so on hover and in the accessible text.
  - 3. The chart's accessible text lists the buckets and their state, so a screen reader user gets the same information.
  - 4. A total across a period applies the threshold to the union of people, not to the sum of buckets, so a week of four different people is not suppressed.
  - 5. The bucket size is fixed per chart and stated, so a person cannot change it to make a bucket smaller.
  - 6. A series with more than half its buckets suppressed is not shown at all, with the reason stated.
  - 7. A test asserts both the per bucket rule and the union rule.
- **Data:** none new.
- **API and events:** the chart data endpoint.
- **UI:** The chart with gaps and the accessible text.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-570, PRM-421, PRM-571.
- **Acceptance:**
  - [ ] Each bucket applies the threshold.
  - [ ] Suppressed buckets draw as stated gaps.
  - [ ] The accessible text lists every bucket state.
  - [ ] Totals use the union of people.
  - [ ] The bucket size is fixed and stated.
  - [ ] A mostly suppressed series is hidden with the reason.
  - [ ] Both rules have tests.
- **Test plan:** a bucket fixture test, a union total test, an accessible text test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The accessible text is Arabic and the bucket labels use the reader's date format.

### PRM-575 Storage and usage by person

- **Parent / sub-features:** parent PRM-570; children PRM-387
- **What it does:** A per person storage list is only for people the reader can already see, and a total by person is never shown as a ranked list under the threshold.
- **Rules and edge cases:**
  - 1. The list shows only people the reader can see through their own permissions.
  - 2. A ranked list of the top five by storage is shown only when at least five people are visible, so the smallest entry is not a single person by subtraction.
  - 3. The list never shows another person's item titles, only sizes.
  - 4. A person always sees their own row, even when the group is below the threshold, because it is their own data.
  - 5. The total for the workspace is shown, and it is not broken down further than the threshold allows.
  - 6. A machine identity appears in the list only if it stores data, and its size is shown as one row, since a machine is not a person.
  - 7. A test asserts the threshold on the ranked list and the own row exception.
- **Data:** none new.
- **API and events:** the storage by person endpoint.
- **UI:** The list with the own row and the threshold state.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-570, PRM-387, PRM-441.
- **Acceptance:**
  - [ ] Only visible people are listed.
  - [ ] The ranked list needs five visible people.
  - [ ] No titles appear.
  - [ ] The own row always shows.
  - [ ] The workspace total is shown.
  - [ ] Machine identities are their own row.
  - [ ] Both rules have tests.
- **Test plan:** a list fixture test, an own row test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Sizes use Arabic digits and names keep their own direction.

### PRM-576 Aggregates and a single item

- **Parent / sub-features:** parent PRM-570
- **What it does:** A count of one item is allowed only when the reader can see the item, so a count never confirms that a hidden item exists.
- **Rules and edge cases:**
  - 1. A count of items is computed over items the reader can see, so it never includes a hidden item.
  - 2. A count that would be zero because everything is hidden shows the same state as a workspace with no items, so the two cannot be told apart.
  - 3. A per folder count follows the same rule and is computed over visible items in that folder.
  - 4. A count of comments, versions, or shares follows the item's visibility, not the reader's comment permission.
  - 5. A count of people follows the people threshold, which is a separate rule from the item visibility rule.
  - 6. The two rules never combine into a number that reveals one hidden item, and a test covers a workspace with one hidden item among visible ones.
  - 7. The refusal copy for a hidden item does not include a count, per the denial rules (PRM-421).
- **Data:** none new.
- **API and events:** counts computed over visible rows only.
- **UI:** The count display.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-570, PRM-421, PRM-380.
- **Acceptance:**
  - [ ] Counts cover visible items only.
  - [ ] Empty and all hidden look the same.
  - [ ] Folder counts follow the rule.
  - [ ] Comment and version counts follow item visibility.
  - [ ] The people rule is separate.
  - [ ] The hidden item fixture test exists.
  - [ ] The denial copy has no count.
- **Test plan:** a hidden item fixture test, a folder count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Counts use Arabic digits with the plural form for the band.

### PRM-577 Aggregates in the access review

- **Parent / sub-features:** parent PRM-570; children PRM-220
- **What it does:** The review shows groups, not individuals, when a group is small, and the reviewer's decision applies to the group.
- **Rules and edge cases:**
  - 1. A review row for a group of four people or fewer shows the group as a unit with no member names, and the decision applies to the whole group.
  - 2. A row for five or more people can be expanded by a reviewer who can see every member.
  - 3. The reviewer's decision on a group is recorded once with the group size, and each member's next review shows the decision.
  - 4. The export follows the same rule, so a group of four appears as one row with no names.
  - 5. A reviewer who cannot see every member of a large group sees the group as a unit as well.
  - 6. The review never shows a count of a group below the threshold, and the row says not enough people.
  - 7. A test asserts the group treatment for both sizes and for the partial visibility case.
- **Data:** a group decision record with the size.
- **API and events:** the review decision endpoint.
- **UI:** The group row and the expand action.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-220, PRM-570, PRM-572.
- **Acceptance:**
  - [ ] Groups of four or fewer are units with no names.
  - [ ] Expansion needs five and full visibility.
  - [ ] Group decisions record the size.
  - [ ] The export follows the rule.
  - [ ] Partial visibility keeps the unit.
  - [ ] No below threshold counts appear.
  - [ ] Both sizes and the partial case are tested.
- **Test plan:** a review fixture test per case, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` the review feature does not exist; `packages/core/src/review.ts` is the study-session module and is unrelated.
- **Arabic and RTL:** The group row is Arabic and the size is shown only when above the threshold.

### PRM-578 Explaining the rule to a person

- **Parent / sub-features:** parent PRM-570
- **What it does:** The rule is explained where it is encountered, in one line, so a missing number is understood rather than reported as a bug.
- **Rules and edge cases:**
  - 1. The explanation is one line: numbers are shown only for groups of five or more, to protect individuals.
  - 2. It appears in the empty state of a suppressed number and in the help text of the surface, not in a separate policy page.
  - 3. It never says the product is protecting privacy in a way that implies the reader is untrusted, and it is written as a shared rule.
  - 4. The line is the same wording on every surface, so a person recognises it.
  - 5. It is translatable like any copy and is not assembled from parts.
  - 6. The threshold value in the line comes from the same constant as the query, so a change updates both.
  - 7. A test asserts the constant appears in the copy.
- **Data:** none new.
- **API and events:** none.
- **UI:** The line on the four surfaces.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-570, PRM-421.
- **Acceptance:**
  - [ ] The one line exists.
  - [ ] It appears in the empty state and the help text.
  - [ ] The wording is shared, not accusatory.
  - [ ] It is the same everywhere.
  - [ ] It is a single translatable string.
  - [ ] The value comes from the constant.
  - [ ] The constant in copy test exists.
- **Test plan:** a copy test with the constant, a surface presence test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is one Arabic sentence with the number spelled out.

### PRM-579 What aggregates cannot promise

- **Parent / sub-features:** parent PRM-570
- **What it does:** The limits are stated, because a threshold reduces re-identification without preventing it.
- **Rules and edge cases:**
  - 1. A threshold of five cannot stop re-identification when a reader already knows who is in a group, such as a team of five.
  - 2. It cannot stop a reader combining several numbers over time to narrow a group.
  - 3. It cannot protect a person whose activity is visible to a reader through the item list itself.
  - 4. It cannot apply to the audit log, where row level records are the point, and the audit log has its own access rules.
  - 5. It cannot stop a person with export rights from exporting many numbers and combining them elsewhere.
  - 6. It does not replace the permission checks, which decide what a reader may see at all.
  - 7. Nothing here weakens a permission check, and a conflict between a useful report and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the help.
- **Repo placement:** `packages/core/src/permissions/aggregates.ts` (new).
- **Dependencies:** PRM-570, PRM-573, PRM-576.
- **Acceptance:**
  - [ ] The known group limit is stated.
  - [ ] The combination over time limit is stated.
  - [ ] The item list limit is stated.
  - [ ] The audit exemption is stated.
  - [ ] The export combination limit is stated.
  - [ ] The permission check distinction is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

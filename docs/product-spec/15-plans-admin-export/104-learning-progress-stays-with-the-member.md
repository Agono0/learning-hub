# 15.104 Learning progress stays with the member

Header: repo read at branch head `ee56f7f1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a scope decision stated once: a workspace's owner and admins administer the workspace, and a member's learning - their cards, streaks, grades, review history - belongs to the member. Usage metering is `03-usage-metering.md` (USE-001, counts of things, not learning); the member list is 09's family; the respondent-metadata stance is `../14-forms-sites-automations/110-what-a-response-records-about-its-respondent.md` (RRM), whose spirit this file applies to members.

Read in the tree before writing:

- `03-usage-metering.md` (what metering counts: objects and actions, never study content)

### LPM-001 An admin sees that a workspace is used, never how a member is doing

- **Parent / sub-features:** 09's family.
- **What it does:** The admin surfaces show membership, roles, object counts and usage meters; they show no per-member learning data: no cards reviewed, no streaks, no retention, no deck contents beyond what the member shares.
- **Rules and edge cases:**
  - 1. The line is drawn at administration: an admin answers "how many decks does this workspace hold" and "who has not accepted their invite," never "is this member keeping up," because a study record in an admin's hands is a performance review the member never agreed to.
  - 2. Per-member learning data has exactly one reader, the member, plus the people the member explicitly shares a deck or stat with through the product's own sharing (DKC-007's family); an admin role never widens that.
  - 3. Usage meters (USE-001) count things - decks, cards, storage - at the workspace level; a per-member breakdown, where one exists (38's family), counts objects, never grades or streaks, and says so in its column headings.
  - 4. A school or company that wants oversight is answered with what the product offers: the member's own exports, voluntarily shared (05's family), stated here so the refusal has a constructive shape and sales never promises the dashboard we refuse to build.
  - 5. The audit log (PRM-040) records administrative acts, and an admin opening a member's deck is not an administrative act, so no grant of it exists anywhere in the roles (PRM-003).
  - 6. A test asserts the admin API surfaces return no per-member review or streak fields.
- **Data:** none; the absence is the contract.
- **API and events:** none; the refusal shapes the admin routes' field sets.
- **UI:** none new; the admin screens simply never grow the columns.
- **Repo placement:** the admin routes (`apps/web`, existing); this file is the review gate for any future column.
- **Dependencies:** 09's family; USE-001; PRM-003; PRM-040; 38's family.
- **Acceptance:**
  - [ ] No admin surface or API returns per-member learning data.
- **Test plan:** the field-set test.
- **Sources:** our design.
- **Baseline:** [ ] verify no admin route exposes revlog-derived per-member data today.
- **Arabic and RTL:** no new surface.

### LPM-002 Aggregates exist only at a size where no one is identifiable

- **Parent / sub-features:** LPM-001.
- **What it does:** Where an admin surface ever shows workspace learning activity, it is an aggregate (a total or an average) computed only when the group meets a stated minimum size, and smaller groups show "too few to report."
- **Rules and edge cases:**
  - 1. The minimum is stated in the UI wherever an aggregate appears, because a threshold the reader cannot see is a promise made in invisible ink (XSV-002's stated-sample-size discipline).
  - 2. A workspace under the threshold shows the meter's object counts only, never a two-person average that names its people by arithmetic.
  - 3. Filtering an aggregate down (by date, then by deck, then again) never narrows past the threshold; the last filter that would cross it reports "too few" instead, because successive honest queries are one dishonest one worn thin.
  - 4. A test covers the threshold, the small-workspace case and the filter-narrowing case.
- **Data:** none.
- **API and events:** none.
- **UI:** the "too few to report" state.
- **Repo placement:** with the aggregate query (`packages/core/src/`, `new`).
- **Dependencies:** LPM-001; XSV-002's discipline.
- **Acceptance:**
  - [ ] No aggregate below the threshold ever renders a number.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the state localizes.

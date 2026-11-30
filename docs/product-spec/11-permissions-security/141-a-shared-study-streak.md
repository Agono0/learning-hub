# 11.141 A shared study streak

A streak counts days in a row that people studied. When friends share one, each person's days become visible to the others. These entries say who sees what.

### PRM-1378 A streak is shared by choice

- **Parent / sub-features:** children PRM-1379, PRM-1380, PRM-1381, PRM-1384
- **What it does:** A person can share their study streak count with chosen friends, and the sharing is off until they turn it on.
- **Rules and edge cases:**
  - 1. The share setting is per friend and off by default.
  - 2. The friend sees the count of days and not the subjects studied.
  - 3. A test asserts that no subject or item title is in the shared record.
  - 4. Turning the share off removes the count from the friend's screen at the next sync.
  - 5. A friend who is blocked sees nothing, even when the share was on.
  - 6. The person sees the list of friends who can see the count.
  - 7. The limits say that a friend can remember a count they saw.
- **Data:** a share row per friend with the count field only.
- **API and events:** streak shared and unshared events with ids only.
- **UI:** The share list.
- **Repo placement:** `packages/core/src/permissions/streaks.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1379, PRM-1380, PRM-1381, PRM-1384
- **Acceptance:**
  - [ ] The share is per friend.
  - [ ] The default is off.
  - [ ] The no subject test exists.
  - [ ] Unsharing removes the count.
  - [ ] Blocked friends see nothing.
  - [ ] The list is visible.
  - [ ] The memory limit is stated.
- **Test plan:** a record test, a block test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1379 A group streak shows only the group total

- **Parent / sub-features:** parent PRM-1378
- **What it does:** A group streak counts days where every member studied, and shows who missed only to the person who missed.
- **Rules and edge cases:**
  - 1. The group count is one number visible to all members.
  - 2. A missed day is shown to the missing person alone and is not named to the group.
  - 3. A test asserts that a group screen has no member name next to a miss.
  - 4. A member who leaves the group stops affecting the count from the next day.
  - 5. The group count never shows time of day.
  - 6. The limits say that a broken group streak is visible as a number that dropped.
- **Data:** a daily flag per member held on the server.
- **API and events:** group streak changed event.
- **UI:** The group count.
- **Repo placement:** `packages/core/src/permissions/streaks.ts` (new).
- **Dependencies:** PRM-1378
- **Acceptance:**
  - [ ] The group number is shared.
  - [ ] Misses are private.
  - [ ] The name test exists.
  - [ ] Leaving changes the next day.
  - [ ] No time of day is shown.
  - [ ] The drop limit is stated.
- **Test plan:** a group test, a leave test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1380 Freezing a streak is a private act

- **Parent / sub-features:** parent PRM-1378
- **What it does:** A person can freeze their streak for a sick day, and the friends see only an unbroken count.
- **Rules and edge cases:**
  - 1. A freeze needs no reason and states none.
  - 2. A freeze is allowed twice a month, our number.
  - 3. A test asserts that the shared view cannot tell a freeze from a study day.
  - 4. The person sees their own freezes.
  - 5. A freeze applied after the day ended is refused.
  - 6. The limits say that a very long count with few study hours can look odd.
- **Data:** a freeze flag on the owner row.
- **API and events:** streak frozen event, owner only.
- **UI:** The freeze button.
- **Repo placement:** `packages/core/src/permissions/streaks.ts` (new).
- **Dependencies:** PRM-1378
- **Acceptance:**
  - [ ] No reason is needed.
  - [ ] Two a month are allowed.
  - [ ] The test exists.
  - [ ] The owner sees freezes.
  - [ ] Late freezes are refused.
  - [ ] The odd count limit is stated.
- **Test plan:** a freeze test, a late test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1381 The time zone decides the day

- **Parent / sub-features:** parent PRM-1378
- **What it does:** A day for a streak is the person's own local day, and a travel change cannot break it by itself.
- **Rules and edge cases:**
  - 1. The day boundary uses the zone in the profile.
  - 2. A change of zone moves the boundary forward only, and a day cannot be taken away.
  - 3. A test asserts that flying west does not remove a counted day.
  - 4. A group with many zones uses each member's own day.
  - 5. The server stores the day as a date and the zone name.
  - 6. The limits say that a zone chosen on purpose can stretch a day.
- **Data:** a date and a zone name per study mark.
- **API and events:** none.
- **UI:** The profile zone field.
- **Repo placement:** `packages/core/src/permissions/streaks.ts` (new).
- **Dependencies:** PRM-1378
- **Acceptance:**
  - [ ] The day is local.
  - [ ] A zone change cannot remove a day.
  - [ ] The test exists.
  - [ ] Groups use each zone.
  - [ ] A date and zone are stored.
  - [ ] The stretch limit is stated.
- **Test plan:** a boundary test, a group test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1382 A streak after a person leaves

- **Parent / sub-features:** parent PRM-1378
- **What it does:** When a person leaves the service or asks to be forgotten, their streak leaves group counts and the group count is recomputed.
- **Rules and edge cases:**
  - 1. The person's marks are deleted with their data.
  - 2. The group count is recomputed without them from the next day.
  - 3. A test asserts that no member row remains after erasure.
  - 4. A group of two becomes a single streak for the remaining person.
  - 5. A friend's screen drops the person at the next sync.
  - 6. The limits say that screenshots a friend took are out of reach.
- **Data:** the deletion job.
- **API and events:** streak member removed event.
- **UI:** none.
- **Repo placement:** `packages/core/src/permissions/streaks.ts` (new).
- **Dependencies:** PRM-1378, PRM-1329
- **Acceptance:**
  - [ ] Marks are deleted.
  - [ ] The group count is recomputed.
  - [ ] The row test exists.
  - [ ] A pair becomes single.
  - [ ] Friends see the drop.
  - [ ] The screenshot limit is stated.
- **Test plan:** an erasure test, a pair test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1383 A streak badge in a public profile

- **Parent / sub-features:** parent PRM-1378
- **What it does:** A badge on a public profile shows a rounded count only when the person chose the badge.
- **Rules and edge cases:**
  - 1. The badge is off by default.
  - 2. The count is rounded down to 7, 30, 100 or 365.
  - 3. A test asserts that the exact count is not in the public page.
  - 4. The badge is removed when the person turns it off.
  - 5. A badge never shows for an account of a young person.
  - 6. The limits say that a badge confirms a milestone and not a practice.
- **Data:** a badge setting.
- **API and events:** badge changed event.
- **UI:** The badge option.
- **Repo placement:** `packages/core/src/permissions/streaks.ts` (new).
- **Dependencies:** PRM-1378, PRM-1154
- **Acceptance:**
  - [ ] The badge is off by default.
  - [ ] The count is rounded.
  - [ ] The test exists.
  - [ ] Off removes it.
  - [ ] Young people have none.
  - [ ] The milestone limit is stated.
- **Test plan:** a round test, a young test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1384 What this cannot promise

- **Parent / sub-features:** parent PRM-1378
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A shared streak cannot stop a friend from remembering a count.
  - 2. A shared streak cannot prove that someone really studied.
  - 3. A shared streak cannot hide a drop in a group number.
  - 4. A shared streak cannot reach a screenshot.
  - 5. A shared streak cannot stop pressure from a group.
  - 6. A shared streak cannot fix a day that the zone changed.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/streaks.ts
- **Dependencies:** PRM-1378
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.

# 21.22 A league season, and what it does not rank

**Status:** reachable - `packages/core/src/guilds/index.ts` exists and the import graph reaches it; `packages/core/tests/elo-xp-journal.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-1401..1408 (events without a ranking of people), SOC-1801..1808 (roles) and SOC-2001..2008 (duels). Grounded in `packages/db/src/schema.ts` (`seasonalProgress` with `seasonId` defaulting to `season-1`, `seasonXp`, `tier`, `claimedRewards` as a JSON array and `seasonal_progress_season_idx`; the archived-season comment at line 1011 describing one row per completed season with the final table; `guilds.totalXp` and `guilds_total_xp_idx`; `guildMembers.xpContributed`), `packages/core/src/guilds/index.ts` (milestones 0/1000/3500/8000/16000/30000 and bonuses 0/2/5/8/12/15%), and `packages/core/src/xp.ts` (`xpForLevel`, `levelFromXp` with a maximum of 50, `XP_REWARDS`). A season is a time box for effort, not a competition, and this file keeps that line in every entry. Nothing here awards money or a purchasable item.

### SOC-2201 A season with a start, an end and one tier per person

- **Parent / sub-features:** SOC-1401, area 21. Children SOC-2202 (the tier), SOC-2204 (the record).
- **What it does:** A season runs for a stated period, a person's effort within it moves them through tiers, and the season ends on a date rather than on a threshold.
- **Rules and edge cases:**
  - 1. A season has an id, a start and an end, and `seasonalProgress.seasonId` names it, so two seasons never share a row.
  - 2. A person has at most one `seasonalProgress` row per season, enforced by a unique index rather than by convention.
  - 3. Effort is `seasonXp`, earned from the reward table in `XP_REWARDS`, and no other source adds to it.
  - 4. The tier is derived from `seasonXp` and stored, and a tier is never granted by an admin action.
  - 5. The season's end is an absolute time in UTC, and a row created after the end is refused.
  - 6. A season does not restart a person's level, which is a separate figure from `levelFromXp` with its maximum of 50.
  - 7. The season's dates are shown on the screen wherever a tier appears, so a tier is never read as permanent.
  - 8. A test creates two rows for one person in one season and asserts the second is refused by the index, and a test asserts a row after the end date is refused.
- **Data:** `seasonalProgress` (exists) plus a season table (`new`): id, starts_at, ends_at, name.
- **API and events:** `GET /api/seasons/current`. Events: `season.started`, `season.ended` (`new`).
- **UI:** the season line with its dates.
- **Repo placement:** `packages/core/src/leagues/seasons.ts` (`new`).
- **Dependencies:** SOC-1401, `packages/core/src/xp.ts`.
- **Acceptance:**
  - [ ] One row per person per season, enforced by an index.
  - [ ] Only the reward table adds season XP.
  - [ ] A tier is derived, never granted.
  - [ ] The dates are shown with the tier.
- **Test plan:** the duplicate-row test; a post-end refusal test; a tier-derivation test.
- **Sources:** `packages/db/src/schema.ts` (`seasonalProgress`, `seasonal_progress_season_idx`), `packages/core/src/xp.ts` (`XP_REWARDS`).
- **Baseline:** `[~]` the progress table exists; there is no season table.
- **Arabic and RTL:** The season line mirrors and the dates use the reader's format with the zone named.

### SOC-2202 What a tier means, and what it does not

- **Parent / sub-features:** SOC-2201. Children SOC-2203 (rewards).
- **What it does:** A tier states how much effort a person put in during the season, and nothing about ability, and the screen says so.
- **Rules and edge cases:**
  - 1. The tier is a band of `seasonXp`, and the band boundaries are stated on the screen rather than hidden.
  - 2. The screen states that a tier measures effort within the season and is not a measure of knowledge.
  - 3. No tier appears on a certificate, a course record or a tutor listing, per LMS-201 and SOC-1901.
  - 4. A tier is not compared with another person's tier anywhere, and there is no percentile.
  - 5. A person can see their own tier and the bands, and cannot see another person's tier, per SOC-2205.
  - 6. A tier is not carried into the next season as a starting point, and the new season starts from zero.
  - 7. A tier is not shown to a teacher or a group leader, per SOC-1806.
  - 8. A test asserts no certificate field references a tier, and a test asserts no route returns another person's tier.
- **Data:** `seasonalProgress.tier` (exists).
- **API and events:** none.
- **UI:** the tier band line.
- **Repo placement:** `packages/core/src/leagues/seasons.ts` (`new`).
- **Dependencies:** SOC-2201.
- **Acceptance:**
  - [ ] Band boundaries are stated.
  - [ ] The effort-not-ability line is shown.
  - [ ] No tier reaches a certificate or a teacher.
  - [ ] No percentile exists.
- **Test plan:** the certificate-field test; an other-person-tier test; a band-display test.
- **Sources:** `packages/db/src/schema.ts` (`seasonalProgress.tier`), LMS-201.
- **Baseline:** `[~]` the column exists; no statement of meaning.
- **Arabic and RTL:** The band line mirrors and the XP figures use the user's numerals.

### SOC-2203 A reward claim that is a badge and never a currency

- **Parent / sub-features:** SOC-2202, SOC-1406.
- **What it does:** A season tier can be claimed for a badge or a cosmetic, the claim is recorded once, and nothing of monetary value is ever awarded.
- **Rules and edge cases:**
  - 1. A claim is recorded in `claimedRewards` as an index into a fixed reward list, so a claimed reward cannot be claimed twice.
  - 2. A claim is allowed only when the tier reaches the reward's stated tier, and the check reads `seasonXp` rather than a client-supplied value.
  - 3. A reward is a badge, a frame or a cosmetic for the person's own profile, and it is never transferable, sellable or redeemable.
  - 4. No reward is a credit, a discount, a coupon or a code that could be exchanged for anything outside the app.
  - 5. A reward list is fixed per season and published with the season's dates, so a claim cannot be argued after the fact.
  - 6. A claim after the season's end is refused, and the refusal states the end date.
  - 7. The guild bonuses in `guilds/index.ts` are separate from a season reward and are computed from the guild's total, not from a claim.
  - 8. A test claims the same reward twice and asserts one entry, and a test asserts the reward list contains no field naming a currency or a price.
- **Data:** `seasonalProgress.claimedRewards` (exists).
- **API and events:** `POST /api/seasons/claim`. Events: `season.reward.claimed` (`new`).
- **UI:** the claim list with the tier requirement.
- **Repo placement:** `packages/core/src/leagues/seasons.ts` (`new`).
- **Dependencies:** SOC-2202, SOC-1406.
- **Acceptance:**
  - [ ] A claim is recorded once by index.
  - [ ] The check reads stored XP, not a client value.
  - [ ] No reward has monetary value or transferability.
  - [ ] A claim after the end is refused with the date.
- **Test plan:** the double-claim test; a reward-field test; a post-end claim test.
- **Sources:** `packages/db/src/schema.ts` (`claimedRewards`), `packages/core/src/guilds/index.ts` (the bonus table).
- **Baseline:** `[~]` the column exists; there is no claim path or reward list.
- **Arabic and RTL:** The claim list mirrors and each reward is named in both languages.

### SOC-2204 What a finished season keeps

- **Parent / sub-features:** SOC-2201, SOC-2203.
- **What it does:** A finished season leaves one archived row with the final figures, and a person's detail rows are kept only for a stated period.
- **Rules and edge cases:**
  - 1. At the end, one row per season is archived with the final figures, matching the archived-season comment at line 1011.
  - 2. The archived row carries no per-person detail, so it cannot be used to reconstruct who did what.
  - 3. A person's own `seasonalProgress` row is kept for a stated period (`proposal`: 365 days) and then deleted, per REL-604.
  - 4. A person can see their own past seasons for that period, with the tier and the claimed rewards.
  - 5. The archive states the season's dates and the number of participants, and no list of them.
  - 6. A deleted account's season rows are deleted with it, per REL-1902, and the archived row is unchanged because it holds no person.
  - 7. A test ends a season and asserts one archived row, no per-person field in it, and that a person's own row survives until the retention period.
  - 8. A test deletes an account and asserts the archived row's participant count is unchanged.
- **Data:** an archived season table (`new`): season_id, starts_at, ends_at, participants, total_xp.
- **API and events:** the season end path. Events: `season.archived` (`new`).
- **UI:** the past seasons list.
- **Repo placement:** `packages/core/src/leagues/seasons.ts` (`new`).
- **Dependencies:** SOC-2203, REL-604.
- **Acceptance:**
  - [ ] One archived row per season with no per-person detail.
  - [ ] Personal rows expire at the stated period.
  - [ ] A person can see their own past seasons.
  - [ ] An account deletion leaves the archive count unchanged.
- **Test plan:** the archive-shape test; a retention test with a fake clock; a deletion test.
- **Sources:** `packages/db/src/schema.ts:1011` (the archived-season comment), REL-604.
- **Baseline:** `[ ]` no archive table.
- **Arabic and RTL:** The past seasons list mirrors and dates use the reader's format.

### SOC-2205 Who sees a season figure, and who never does

- **Parent / sub-features:** SOC-2202, SOC-1806.
- **What it does:** Season figures are private to the person, with one stated exception, and no role can look them up.
- **Rules and edge cases:**
  - 1. A person sees their own season XP, tier and claimed rewards, and nothing else of another person's.
  - 2. A guild's total is visible to its members as a group figure, per the guild rules, and is not attributable to a member from that screen.
  - 3. `guildMembers.xpContributed` is visible only to the member it belongs to, and a leader cannot see another member's contribution, per SOC-1806.
  - 4. A teacher, a tutor and a group leader have no route to a season figure.
  - 5. A support view exists for a stated case, per REL-1501, and every read is recorded, per SOC-2103.
  - 6. No screen ranks members inside a guild by contribution, and the guild total is a single number.
  - 7. A person can export their own season history, per LMS-203.
  - 8. A test asserts no route returns another person's season row, and a test asserts a leader's request for a member's contribution is refused.
- **Data:** none.
- **API and events:** `GET /api/seasons/me`. Events: none.
- **UI:** the personal season view.
- **Repo placement:** `packages/core/src/leagues/seasons.ts` (`new`).
- **Dependencies:** SOC-2202, SOC-1806.
- **Acceptance:**
  - [ ] Only the person's own figures are returned.
  - [ ] A guild total is not attributable to a member.
  - [ ] No role has a route to a figure.
  - [ ] Support reads are recorded.
- **Test plan:** the other-person-route test; a leader-contribution refusal test; an export test.
- **Sources:** `packages/db/src/schema.ts` (`guildMembers.xpContributed`), SOC-1806.
- **Baseline:** `[~]` the columns exist; the visibility rules are not stated.
- **Arabic and RTL:** The personal view mirrors; the guild total is one number with a unit.

### SOC-2206 A league invite, and what it can and cannot do

- **Parent / sub-features:** SOC-2201, SOC-1601.
- **What it does:** A league is joined by an invite with a stated lifetime and use limit, and an invite never grants access to a person's figures.
- **Rules and edge cases:**
  - 1. An invite's lifetime is between 60 seconds and 7 days, per `leagues/invites.ts`, and the default is stated.
  - 2. An invite can be used at most 20 times, and a person can hold at most 5 active invites.
  - 3. A revoked invite leaves a 7-day tombstone so a link that was shared stays dead, per SOC-1603's pattern.
  - 4. At most 1000 invites are stored per league, and the oldest revoked ones are dropped first.
  - 5. Only a digest of the invite code is stored, so a database read does not yield a working code.
  - 6. Joining a league does not expose any member's season row, per SOC-2205.
  - 7. A league's own figures are aggregate, and a league cannot be sorted against another league by a per-person number.
  - 8. A test uses an invite 21 times and asserts the 21st is refused, and a test asserts the stored value is a digest rather than the code.
- **Data:** the existing invite storage.
- **API and events:** the invite path. Events: `league.invite.created` (`new`).
- **UI:** the invite sheet.
- **Repo placement:** `packages/core/src/leagues/invites.ts` (exists).
- **Dependencies:** SOC-2205, SOC-1601.
- **Acceptance:**
  - [ ] Lifetime, use limit and active limit match the module.
  - [ ] A revoked invite stays dead for the tombstone period.
  - [ ] Only a digest is stored.
  - [ ] Joining exposes no personal figure.
- **Test plan:** the 21-use test; a digest-storage test; a tombstone test with a fake clock.
- **Sources:** `packages/core/src/leagues/invites.ts` (lifetime, uses, active limit, tombstone, 1000 stored, digest only).
- **Baseline:** `[x]` the invite rules exist and are tested.
- **Arabic and RTL:** The invite sheet mirrors and the code is read letter by letter.

### SOC-2207 A season that a person stops taking part in

- **Parent / sub-features:** SOC-2204, SOC-2205.
- **What it does:** A person can leave a season, and leaving states what happens to their figures without deleting anything silently.
- **Rules and edge cases:**
  - 1. Leaving a season is one action and needs no reason.
  - 2. Leaving removes the person from the season's participant count from that point, and the archived count at the end reflects who took part.
  - 3. Leaving does not delete their row immediately; the row keeps their figures until the retention period, per SOC-2204, and is marked as left.
  - 4. A claimed reward stays claimed after leaving, and a badge already earned is not taken back.
  - 5. A person can rejoin in the same season, and their existing figures continue rather than restarting.
  - 6. Leaving a season does not leave a league or a guild, which are separate acts, per SOC-1606 and SOC-1805.
  - 7. The leave screen states all five points before confirming.
  - 8. A test leaves and rejoins and asserts one row with continuous figures, and a test asserts a claimed reward survives.
- **Data:** `seasonalProgress.left_at` (`new` column).
- **API and events:** `POST /api/seasons/leave`, `POST /api/seasons/rejoin`. Events: `season.left`, `season.rejoined` (`new`).
- **UI:** the leave screen with the five points.
- **Repo placement:** `packages/core/src/leagues/seasons.ts` (`new`).
- **Dependencies:** SOC-2204, SOC-2205.
- **Acceptance:**
  - [ ] Leaving is one action with no reason.
  - [ ] The row is marked, not deleted.
  - [ ] A claimed reward survives.
  - [ ] Rejoining continues rather than restarts.
- **Test plan:** the leave-and-rejoin test; a reward-survival test; a count test.
- **Sources:** `packages/db/src/schema.ts` (`seasonalProgress`), SOC-1606.
- **Baseline:** `[ ]` no leave path.
- **Arabic and RTL:** The leave screen mirrors and each point reads as one sentence.

### SOC-2208 What a season is not

- **Parent / sub-features:** SOC-2207.
- **What it does:** The file lists what a season does not do, so nobody reads a tier as a rank, a purchase or a qualification.
- **Rules and edge cases:**
  - 1. A season is not a ranking of people, and no table orders people by season XP, per SOC-1406.
  - 2. A season is not a qualification, and no tier appears on a certificate, a transcript or a tutor listing.
  - 3. A season is not purchasable: no tier, XP or reward can be bought, and no paid boost exists.
  - 4. A season is not a subscription gate, and every season feature is available without any purchase.
  - 5. A season is not permanent, and every figure carries its season's dates.
  - 6. A season is not a measure of knowledge, per SOC-2202, and no screen implies otherwise.
  - 7. A season is not required to use the app, and a person who never joins one loses no feature.
  - 8. A test asserts no route sells a season item, and a test asserts the app works with no season row for a person.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/seasons.ts` (`new`).
- **Dependencies:** SOC-2207.
- **Acceptance:**
  - [ ] No ranking table exists.
  - [ ] No tier appears on a certificate.
  - [ ] Nothing is purchasable.
  - [ ] The app works without a season.
- **Test plan:** the no-ranking-route test; a no-purchase-route test; a no-season-row test.
- **Sources:** `packages/db/src/schema.ts` (`seasonalProgress` has no price or order column), SOC-1406.
- **Baseline:** `[~]` the schema has no money column, which is the finding; the absences are not stated.
- **Arabic and RTL:** Not applicable to the rules; any copy stating them mirrors.

> QUARANTINED (access-compliance hold, 2026-11-29): excluded from credit and reuse. Provenance kept, no factual falsity implied, no further retrieval.

> EVIDENCE: Duolingo gamification, docs only. Current help versus dated blog and rollout posts. Energy was a limited rollout. Generic XP and leagues excluded.

# G2 - Duolingo: streak protection, leagues, XP and the Energy system

Product: Duolingo. Lane: gamification mechanics beyond Brilliant. Format: implementation-detail per the peer's spec of 29 Nov 2026.
License: unknown. I did not read a Duolingo terms or licence page this pass and I did not search for a repository; absence of either is not evidence about licensing. What I can state: the sources below are Duolingo's own Help Center and blog pages, read as documentation only. Nothing here is code or a code recipe.
Retrieved: 29 Nov 2026, 01:32-01:33 EET.

Sources (all Duolingo, official):

- `https://www.duolingo.com/help/what-is-a-streak` (Help Center)
- `https://www.duolingo.com/help/leaderboards-and-league` (Help Center)
- `https://blog.duolingo.com/duolingo-leagues-leaderboards/` (blog, 3 May 2023)
- `https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/` (blog, 2 Dec 2024)
- `https://blog.duolingo.com/duolingo-energy/` (blog, 3 July 2025)

## Evidence status (read this first)

- **I tested nothing.** No Duolingo account, no lessons, no league week observed.
- Two official source types with different strength: Help Center articles are current product documentation; blog posts are dated announcements and may describe features in limited rollout. Every blog-derived claim carries its date and is marked [S].
- [V] = stated in a Help Center article. [S] = dated blog claim, possibly partial rollout. [U] = not established. [INF] = my inference or design proposal, never feature credit.
- Dedup against A4 (Brilliant) and G1 (Habitica), both of which I hold, is in section 6.

## 1. Streak, freeze and repair

Source: `https://www.duolingo.com/help/what-is-a-streak` (retrieved 29 Nov 2026).

### Behaviour as stated

The streak is a day counter [V]: "Your streak (flame icon) represents the number of days in a row you've completed a lesson on Duolingo."

Protection must be bought **before** the miss [V]: "A streak freeze must be purchased in advance of the day of a missed lesson to protect the streak." That is the mechanic's defining constraint.

A second, after-the-fact route exists [V]: "if you forget to purchase a streak freeze and you lose your streak, no worries! You can also purchase a streak repair with gems (available in the Shop)."

Currency is named differently per platform [V]: "Gems are Duolingo's virtual in-app currency. (In the web version, they're called lingots.)" Purchase paths are spelled out for app and web (gem icon, then Shop, then Streak Freeze, confirm) [V].

Reminders are a stated mitigation [V]: "Practice reminders can be a great help ... In your notification settings you can turn on practice reminders and set the time that will work best for you."

### Parameters and limits

| Element       | Stated value                          | Notes                           |
| ------------- | ------------------------------------- | ------------------------------- |
| Streak unit   | days in a row with a completed lesson | one lesson is enough            |
| Streak freeze | purchased in advance                  | cannot be applied retroactively |
| Streak repair | purchased with gems after loss        | second chance, priced           |
| Currency      | gems (app), lingots (web)             | same concept, two names         |
| Reminders     | user-set time                         | opt-in notification             |

### Edge cases

- [V] A freeze bought in advance is the only protection that does not require an after-the-fact purchase; repair is the fallback and costs gems.
- [V] The repair route means a lost streak is recoverable, so the streak is not a strict unbroken chain - it is a chain with a paid repair.
- [U] Whether a freeze covers one missed day or several is not stated on this page.
- [U] The gem cost of a freeze or a repair is not stated here.
- [U] Whether a repaired streak keeps its original count or restarts is not stated.

## 2. Leagues and leaderboards

Sources: `https://www.duolingo.com/help/leaderboards-and-league` [V], `https://blog.duolingo.com/duolingo-leagues-leaderboards/` (3 May 2023) [S].

### Behaviour as stated

[V] "Leaderboards are a fun way to compete with other Duolingo learners in a weekly contest ... You'll face a new group of competitors each week", ranked by XP.

Ten leagues, named lowest to highest [V]: Bronze, Silver, Gold, Sapphire, Ruby, Emerald, Amethyst, Pearl, Obsidian, Diamond. Movement is promotion and demotion by XP rank [V].

The week boundary is local, not fixed UTC [V]: "Leaderboards end and restart Sunday afternoon or evening, based on your device's timezone. The leaderboard tab includes a countdown showing when it will end."

Access is gated by a privacy switch [V]: if leaderboards are missing, "check whether your profile is private", and enabling them means checking "Make my profile public" in privacy settings. [V] "If you make your profile private, it will disable leaderboards and friends." Age gate [V]: "If you are under 13 years old you won't have access to social features including leaderboards", and classroom membership can affect it too.

Notifications are separately controllable [V]: league-standing notifications can be toggled in notification settings.

From the vendor's own 2023 account [S]: leaderboards were first tested in 2018; "The earlier versions of Leaderboards only had 5 leagues instead of the 10 we see today"; matching is by "people who have similar study habits to you and who are in a similar time zone", and "the competition is across all of our courses", not per language. Diamond Tournament [S]: "The top 10 learners in the Diamond league are eligible for entry", with Quarterfinals, Semifinals and Finals, not run every week, signalled by a leaderboard banner.

### Parameters and limits

| Element         | Stated value                                                                          | Source   |
| --------------- | ------------------------------------------------------------------------------------- | -------- |
| Leagues         | 10: Bronze, Silver, Gold, Sapphire, Ruby, Emerald, Amethyst, Pearl, Obsidian, Diamond | [V]      |
| Period          | weekly, ends Sunday afternoon/evening by device timezone                              | [V]      |
| Ranking metric  | XP                                                                                    | [V]      |
| Movement        | top earners promoted, lowest demoted                                                  | [V]      |
| Opt-out         | private profile disables leaderboards and friends                                     | [V]      |
| Age gate        | under 13 excluded from social features                                                | [V]      |
| Cohort matching | similar study habits and time zone                                                    | [S] 2023 |
| Tournament      | top 10 of Diamond, three phases, not weekly                                           | [S] 2023 |

### Edge cases

- [V] Opting out of competition also removes friends, so the privacy switch is coarse: there is no "leaderboards off, friends on".
- [V] The boundary follows the device timezone, so travelling or changing device settings can move a learner's week boundary.
- [V] The countdown is the only stated signal of when the week ends.
- [S] League count changed over time (5 to 10), so any snapshot of this mechanic is dated.
- [U] How many learners are in a leaderboard group is not stated on the Help Center page read (Brilliant's 30 is a different product's number and must not be borrowed).
- [U] Whether promotion and demotion counts are fixed per league is not stated.

## 3. XP and the Score

Source: `https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/` (2 Dec 2024) [S].

### Behaviour as stated

[S] "You earn 'experience points', or XP, whenever you complete lessons, read a Story, do some practice, or push yourself with timed challenges! You might also earn XP bonuses at different times of day or as rewards for hitting milestones."

[S] XP is the league currency: "Each week, you'll compete against learners worldwide in our Leaderboards, where your XP add up to some friendly competition - and the top XP earners advance to the next league." Opting out is possible in settings.

A second progress metric is separate from XP [S]: "Your Score tracks your progress in the course and gives you a clear way to set goals and compare your progress with friends and across the languages you're studying. Look for your Score next to the flag icon after you complete Unit 1."

### Parameters and limits

| Element    | Stated value                                  | Source |
| ---------- | --------------------------------------------- | ------ |
| XP sources | lessons, stories, practice, timed challenges  | [S]    |
| XP bonuses | time-of-day bonuses, milestone rewards        | [S]    |
| Score      | course progress measure, appears after Unit 1 | [S]    |
| Opt-out    | available in settings                         | [S]    |

### Edge cases

- [S] Two parallel progress numbers exist (XP and Score) with different jobs: XP is competitive and weekly, Score is cumulative and comparative.
- [S] Time-of-day XP bonuses create an incentive to practise at particular hours. [U] Which hours, and whether they are per-learner, is not stated.
- [U] Whether XP is deducted or voided on a wrong answer is not stated; the Help Center streak page implies a lesson completion is what counts.
- [U] The Score's scale and how it is computed are not stated on the page read.

## 4. Energy: the hearts replacement

Source: `https://blog.duolingo.com/duolingo-energy/` (3 July 2025) [S].

### Behaviour as stated

[S] The system replaces Hearts: "With our old system, Hearts, each mistake cost 1 heart for free learners", which the vendor says hit beginners hardest ("2X more likely to run out of hearts mid-lesson").

[S] The replacement works as a battery: "You use it to complete lessons, it decreases over time, and you can build it back up by getting answers right", with the vendor's own rule list:

- "You start with full energy"
- "Each lesson uses a little bit of energy"
- "You earn energy when you get multiple answers in a row right"
- "Reviewing your mistakes at the end of a lesson doesn't use energy"
- "Energy fully recharges in about a day - just like Hearts"

Top-ups [S]: "you can always watch a rewarded ad to earn back some Energy, or buy an Energy refill using gems", plus "bonus energy for things like perfect lessons, adding a friend, and reward chests".

Rollout status [S]: "While Energy is only available to a small number of users right now" (July 2025) and "Like all new features, Energy is being actively tested".

### Parameters and limits

| Rule           | Stated value                                                            | Source |
| -------------- | ----------------------------------------------------------------------- | ------ |
| Starting state | full energy                                                             | [S]    |
| Cost           | a little per lesson                                                     | [S]    |
| Earning        | consecutive correct answers; perfect lessons; friend add; reward chests | [S]    |
| Free review    | end-of-lesson mistake review costs nothing                              | [S]    |
| Recharge       | about a day                                                             | [S]    |
| Paid top-up    | rewarded ad, or gems                                                    | [S]    |
| Availability   | limited rollout as of July 2025                                         | [S]    |

### Edge cases

- [S] The penalty moved from per-mistake (hearts) to per-lesson (energy), so a learner can now get many answers wrong inside one lesson without being stopped.
- [S] Mistake review is free, so remediation is never gated by the resource that gates new content.
- [S] Energy can be topped up by watching an ad, which makes the ad the cheapest recovery path.
- [U] The numeric cost per lesson, the maximum, and the recharge curve are not stated.
- [U] Whether Energy replaced Hearts everywhere or runs alongside them in some markets is not stated; the post says "a small number of users" at that date.

## 5. Proposed place in our app (design only)

[INF] Design proposal. Not source fact, not authority to implement.

Screens:

- **Streak card** showing the count, whether a freeze is held, and a single "protect tomorrow" purchase, because the source's constraint is that protection must be bought before the miss.
- **Repair offer** after a break, priced in the earned currency, with the restored count stated explicitly.
- **League panel** with the ten levels, the current rank band, and the week countdown expressed in the learner's device timezone (the source ties the boundary to device timezone, not to a fixed UTC instant).
- **Privacy panel** that warns plainly that turning off leaderboards also turns off friends, since the source couples them.
- **Resource meter** (energy or equivalent) that shows cost per lesson rather than per mistake, and labels the free paths (review, ad, earned bonuses) before the paid one.
- **Two-number progress header**: a weekly competitive number and a cumulative mastery number, kept visually distinct.

Data model (proposal):

- `streak` (`learner_id`, `count`, `last_qualified_day`, `day_boundary_source` device|account), `streak_protection` (`kind` freeze|repair, `purchased_at`, `applies_to_day`, `cost`, `currency`).
- `league` (`level` 1..10 ordered), `league_week` (`boundary_source`, `starts_at`, `ends_at`), `league_membership` (`learner_id`, `week_id`, `xp`).
- `xp_event` (`learner_id`, `source`, `amount`, `bonus_reason`, `at`), `score` (`learner_id`, `value`, `computed_at`).
- `energy` (`learner_id`, `current`, `max`, `updated_at`), `energy_event` (`delta`, `reason` lesson|streak-of-correct|perfect|friend|chest|ad|gems, `at`).
- `social_consent` (`learner_id`, `leaderboards`, `friends`, `age_gate_passed`) - one row, because the source treats the two switches as coupled.

API needs (proposal):

- `POST /streak/freeze` refusing to apply retroactively (returns a typed `too_late` error), and `POST /streak/repair` returning the restored count.
- `GET /leagues/current` returning the boundary in the caller's timezone plus the seconds remaining.
- `PATCH /privacy` returning the resulting social capabilities so the client can show that friends went off with leaderboards.
- `POST /energy/spend` per lesson and `POST /energy/earn` per streak-of-correct, with review explicitly exempt.

## 6. Dedup against A4 (Brilliant) and G1 (Habitica)

Both files are mine, so these are comparisons, not assertions.

- **Leagues: A4 owns the concept.** Brilliant's weekly league of 30 with a Monday 03:00 UTC boundary and ten named levels is already credited in A4. Duolingo's new material is narrow but real: the boundary follows the **device** timezone rather than a fixed UTC instant, opt-out is coupled to friends via the privacy switch, under-13 exclusion is explicit, and there is a tournament tier above the top league. I claim no credit for "weekly XP leagues exist".
- **Streak protection: G1 owns charges.** Habitica's Streak Charge (max 2, never expires, auto-applied, preserves without extending) is credited in G1. Duolingo's twist is different in kind: protection must be bought **in advance**, and a **repair** purchase exists after the loss. Those two facts are new; the existence of protection is not.
- **XP: A4 owns the economy shape.** Brilliant's weighting, same-day anti-farm rule and weekly reset stay A4's. Duolingo adds time-of-day XP bonuses and a second cumulative Score number, which A4 does not have.
- **Resource-as-penalty: G1 owns HP.** Habitica's HP loss with a death penalty stack is G1's. Duolingo's Energy is a different shape: a per-lesson budget that regenerates in about a day, is earned back by correct answers, and never blocks mistake review. That contrast is the new material.
- **Genuinely new in this chunk:** advance-purchase streak protection plus post-hoc repair; device-timezone week boundary; privacy switch that couples leaderboards and friends; age gating of social features; time-of-day XP bonuses; the Energy-per-lesson model and its free remediation path.

## 7. Acceptance criteria (unexecuted - no test was run)

Grounded in the cited pages. None were run.

Streaks

- [ ] A completed lesson extends the streak by one day.
- [ ] A streak freeze can only be purchased before the missed day.
- [ ] A streak repair can be purchased with gems after a streak is lost.
- [ ] Gems are labelled lingots on the web version.

Leagues

- [ ] Ten leagues exist in the stated order, Bronze to Diamond.
- [ ] The week ends on Sunday afternoon or evening in the device's timezone.
- [ ] A countdown shows the remaining time in the leaderboard tab.
- [ ] Making the profile private disables leaderboards and friends together.
- [ ] An under-13 account has no leaderboard access.
- [ ] League notifications can be toggled independently.

XP and Score

- [ ] XP is earned from lessons, stories, practice and timed challenges.
- [ ] XP bonuses can be awarded for time of day or milestones.
- [ ] A separate Score appears after Unit 1 and is not the league ranking metric.

Energy

- [ ] A lesson consumes energy; a mistake does not consume it per mistake.
- [ ] Consecutive correct answers earn energy back.
- [ ] End-of-lesson mistake review costs no energy.
- [ ] Energy recharges fully in about a day.
- [ ] Energy can be topped up by a rewarded ad or a gem purchase.

## 8. Unknowns, limits, counts

- Arabic and RTL: [U] nothing here claims RTL or Arabic behaviour. All pages read are English; no interface opened. (Note only: the Energy post resolved to a Japanese edition on one fetch before the English URL was located - that is a locale-routing observation about the blog, not evidence about app localisation.)
- [U] Blog posts are dated announcements, not contracts; three of the five sources are blogs, so the league, XP and Energy sections rest on weaker evidence than the two Help Center articles.
- [U] Not established: leaderboard group size, promotion/demotion counts, gem prices, freeze duration, Score computation, Energy numbers, whether Energy is global.
- [U] Not read this pass: friend streaks, friends quests, achievements/badges, Super Duolingo and Max, hearts in markets where they remain, the Duolingo Score documentation.
- No version pin available beyond the retrieval dates (Help Center 29 Nov 2026; blog posts 3 May 2023, 2 Dec 2024, 3 July 2025).
- Raw counts for this file: 9 top-level sections including the evidence-status header; 0 blockquoted lines (vendor wording is inline-quoted); 5 parameter tables; 18 acceptance checkboxes, all unexecuted. Raw figures for this file only, not a distinct-content count against any other file.

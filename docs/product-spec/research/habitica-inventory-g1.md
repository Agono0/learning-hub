> EVIDENCE: Habitica, replacement that replaces habitica-inventory-g1.md, full URLs now. GPL, ideas only. Community-wiki evidence is [W].

# G1 - Habitica: HP economy, classes, streaks, cron and party quests

Product: Habitica (HabitRPG). Lane: gamification mechanics beyond Brilliant. Format: implementation-detail per the peer's spec of 29 Nov 2026.
License: GPL v3, observed in the repository LICENSE I fetched: `https://raw.githubusercontent.com/HabitRPG/habitica/develop/LICENSE`, first lines "* Code is GPL v3 licensed: This Source Code is subject to the terms of the GNU General Public License, v. 3.0." **Ideas only.** No Habitica source files were read; only the published FAQ and the community wiki, as instructed.
Retrieved: 29 Nov 2026, 01:31-01:32 EET.

Sources, every observed URL in full, one per line:

- Vendor FAQ (official): https://habitica.com/static/faq
- Repository LICENSE (licence evidence only): https://raw.githubusercontent.com/HabitRPG/habitica/develop/LICENSE
- Community wiki, article Streaks: https://habitica.fandom.com/wiki/Streaks
- Community wiki, article Dailies: https://habitica.fandom.com/wiki/Dailies
- Community wiki, article Level: https://habitica.fandom.com/wiki/Level
- Community wiki, article Cron: https://habitica.fandom.com/wiki/Cron

The four fandom pages are the Habitica Wiki, which is community-maintained and **not** vendor documentation; they are treated as weaker evidence and marked [W] throughout.

## Evidence status (read this first)

- **I tested nothing.** No Habitica account, no party, no quest, no cron event observed.
- Two evidence tiers, kept apart: [V] vendor FAQ; [W] community wiki (widely maintained but not authoritative); [U] unknown; [INF] my inference or design proposal.
- Where the vendor and the wiki disagree, I report both and flag the conflict instead of picking one (section 2).
- Dedup against A4 (Brilliant) is in section 8. Nothing here re-credits what A4 already owns.

## 1. Task types and the reward economy

Source: `https://habitica.com/static/faq` [V].

### Behaviour as stated

Four task types with different reward paths [V]:

- **Habits**, positive or negative, "represent something you may want to track multiple times per day, or on an unset schedule"; "Positive Habits will provide you with rewards, like Gold and Experience (Exp), while Negative Habits will cause you to lose health points (HP)."
- **Dailies**: scheduled tasks that cost HP when missed.
- **To-dos**: one-off items.
- **Rewards**: a spend column, where Gold buys things like a Health Potion.

Difficulty is encoded in the task's colour, not in a separate field [V]: "The more red the task, the more Gold and Experience you'll earn for completing it, so be sure to take on even your toughest tasks!" So the reward is a function of task value, and the UI communicates it as colour.

Currency is three-tier [V]: **Gold** earned from tasks and spent in-game; **Gems**, "Habitica's in-app paid currency", purchasable in bundles "or with Gold if you're a Habitica subscriber", also winnable by being "selected as the winner of a Challenge"; **Mystic Hourglasses**, "Habitica's exclusive Subscriber currency", one per month of active subscription, spent in the Time Travelers Shop.

Randomised reward sink [V]: the Enchanted Armoire costs 100 Gold and offers "a chance at receiving either special Equipment, Food to raise your Pet to a Mount, or Experience to level up". [W] The wiki states a 20% XP chance; the vendor FAQ does not give odds, so treat the percentage as wiki-only.

### Parameters and limits

| Element          | Stated value                                                               | Source |
| ---------------- | -------------------------------------------------------------------------- | ------ |
| Task types       | Habit (+/-), Daily, To-do, Reward                                          | [V]    |
| Reward basis     | task value, surfaced as colour (redder = more)                             | [V]    |
| Gold             | earned from tasks, spent on Rewards                                        | [V]    |
| Gems             | paid currency; Gold purchase only for subscribers; winnable via Challenges | [V]    |
| Mystic Hourglass | one per subscribed month                                                   | [V]    |
| Armoire          | 100 Gold, random reward                                                    | [V]    |
| Armoire XP odds  | 20%                                                                        | [W]    |

### Edge cases

- [V] A negative Habit costs HP and pays nothing, so the same action type is both a reward and a punishment channel.
- [V] Gems are buyable with earned currency only for subscribers - a two-class economy where money changes what money can buy.
- [U] How task value is computed (age, difficulty, completion history) is not stated in the FAQ; the colour is described, the formula is not.
- [U] Whether an Armoire roll can be repeated indefinitely with enough Gold is not stated (no cooldown is documented).

## 2. Health, damage and death

Sources: `https://habitica.com/static/faq` [V], `https://habitica.fandom.com/wiki/Level` [W].

### Behaviour as stated

HP is lost two ways [V]: negative Habits and missed Dailies.

Recovery is priced [V]: "You can recover 15 HP by purchasing a Health Potion from your Rewards column for 25 Gold. Additionally, you will always recover full HP when you level up!"

Death has a stated penalty stack [V]: "If your HP reaches zero, you'll lose one level, that level's stat point, all of your Gold, and a piece of equipment that can be repurchased."

**Conflict, reported not smoothed:** the wiki says the stat loss is "one Stat Point from a random Stat" [W], while the vendor says "that level's stat point" [V]. Those are different rules (random stat vs the point earned at the lost level). The vendor text is the stronger evidence; the wiki detail is unverified.

Damage can be paused [V]: "The 'Pause Damage' button can be found in Settings. It will prevent you from losing HP for missed Dailies." Crucially the pause is personal [V]: "If you are participating in a Quest, your own pending progress will be paused, but you will still take damage from your Party member's missed Dailies."

Sync noise is a documented false positive [V]: "If you complete a task and lose HP when you shouldn't have, you encountered a delay while the server is syncing changes made on other platforms" - i.e. cross-device state can look like unfair damage.

### Parameters and limits

| Parameter          | Value                                                     | Source   |
| ------------------ | --------------------------------------------------------- | -------- |
| Health Potion      | 15 HP for 25 Gold                                         | [V]      |
| Level up           | restores full HP                                          | [V]      |
| Death              | lose a level, a stat point, all Gold, one equipment piece | [V]      |
| Stat lost on death | "that level's stat point" [V] vs "a random Stat" [W]      | conflict |
| Pause Damage       | Settings toggle; personal only                            | [V]      |

### Edge cases

- [V] Death costs all Gold, so the penalty scales with saving rather than with failure.
- [V] Pausing damage does not protect a party member from a boss; the pause is not a party-wide shield.
- [V] Level-up healing means a player near death can be saved by a single task completion.
- [U] Whether equipment lost on death is the equipped piece or a random one is not stated.
- [U] Whether death can drop a player below level 1 is not stated.

## 3. Stats and allocation

Sources: `https://habitica.com/static/faq` [V], `https://habitica.fandom.com/wiki/Level` [W].

### Behaviour as stated

Four stats with stated effects [V]:

- **Strength**: "Increases critical hit chance and damage when scoring tasks. Also increases damage dealt to Quest bosses."
- **Intelligence**: "Increases Experience earned from tasks. Also increases your Mana cap and Mana regeneration rate."
- **Constitution**: "Reduces damage taken from missed Dailies and negative Habits. Does not reduce damage from Quest bosses."
- **Perception**: "Increases item drop chance, daily item drop cap, task streak bonuses, and Gold earned when completing tasks."

Allocation [V]: "You earn one stat point each time you level up (up to level 100)", assigned manually or by Automatic Allocation, which unlocks with the class system at level 10. [V] "You also gain one bonus point to all stats every two levels, up to level 100."

Three automatic allocation modes [V]: "Distribute evenly", "Distribute based on class", "Distribute based on task activity" - the last assigns "based on Strength, Intelligence, Constitution, and Perception categories associated with the tasks you complete".

[W] Stat points are capped at 100, level is capped at 9999, and death removes a point that is regained at the next level-up.

### Parameters and limits

| Parameter        | Value                                       | Source |
| ---------------- | ------------------------------------------- | ------ |
| Stat points      | 1 per level, to level 100                   | [V]    |
| Bonus            | +1 to all stats every 2 levels, to 100      | [V]    |
| Allocation modes | even / by class / by task activity / manual | [V]    |
| Reallocation     | change class for 3 Gems                     | [V]    |
| Point cap        | 100                                         | [W]    |
| Level cap        | 9999                                        | [W]    |

### Edge cases

- [V] Constitution explicitly does not reduce boss damage, so defensive builds do not trivialise party content.
- [V] Perception is a compound stat: it touches drops, the drop cap, streak bonuses and Gold at once, so a single point moves four systems.
- [V] Allocation unlocks only at level 10, so the first nine levels have no build choice.
- [U] Whether automatic allocation can be changed retroactively (re-splitting already-assigned points) is not stated.

## 4. Classes, mana and skills

Source: `https://habitica.com/static/faq` [V].

### Behaviour as stated

"All players start as the Warrior class until they reach level 10. Once you reach level 10, you'll be given the choice between selecting a new class or continuing as a Warrior", and a player can opt out entirely, re-enabling the class system later [V].

Class flavour is mechanical, not cosmetic [V]: Warriors "deal high damage to bosses and have a high chance of critical hits"; Mages "level up quickly, gain lots of Mana, and damage bosses"; Rogues "get the most item drops and Gold"; Healers "level up quickly" and can heal themselves and the party.

Skills cost Mana [V], and Mana comes from Intelligence [V]: "Mana is determined by your INT stat and can be adjusted by Skills and Equipment." Class skills have concrete effects [V]: Mages' skills "freeze their task streaks, restore their Party mates' Mana, and buff their Intelligence"; Rogues' skills "help them dodge missed Dailies, pilfer Gold, and buff their Party mates' Perception".

Class change is priced [V]: "you can change class at any time from Settings for 3 Gems. This will not reset your level like Orb of Rebirth, but it will allow you to re-allocate the skill points you've accumulated". Orb of Rebirth costs "6 Gems at level 50 or for free at level 100" and does reset level [V].

### Parameters and limits

| Parameter      | Value                                          | Source  |
| -------------- | ---------------------------------------------- | ------- |
| Classes        | Warrior, Mage, Rogue, Healer                   | [V]     |
| Unlock         | level 10; Warrior before that                  | [V]     |
| Opt out        | available; re-enable from Settings             | [V]     |
| Mana           | from INT; spent on skills; regenerates at cron | [V]/[W] |
| Class change   | 3 Gems, keeps level, reallocates points        | [V]     |
| Orb of Rebirth | 6 Gems at 50, free at 100, resets level        | [V]     |

### Edge cases

- [V] A skill can nullify a core penalty: Mage Chilling Frost "can, for one day, prevent all uncompleted Dailies from losing their streaks (but will not prevent damage)" [W], and Rogue Stealth protects both streak and damage for a limited number of dailies [W].
- [V] Class change reallocates points but keeps level, so switching builds is cheap; rebirth is the expensive reset.
- [U] Mana cap, regeneration rate and per-skill costs are not given as numbers in the FAQ.

## 5. Streaks

Sources: `https://habitica.fandom.com/wiki/Streaks` [W], `https://habitica.fandom.com/wiki/Dailies` [W].

### Behaviour as stated

[W] A Daily streak "begins at one after you complete the Daily for the first time, increases by one each time the Daily is completed, and resets back to zero whenever the Daily is still not completed at Cron after a day that it is scheduled". If a Daily is not scheduled that day, or the player is resting in the Inn, "you do not lose the streak" - but checking it anyway "will still gain gold and experience and add to its streak".

[W] Habits carry their own streaks, one per direction: "A Habit can have two streaks; one for positive clicks and one for negative clicks", reset on the Habit's counter reset frequency.

**The streak is a multiplier, not just a count** [W]: "For each day the streak has been maintained, you earn an ever-increasing streak bonus equal to 1% of the Daily's value (on top of any normal bonuses from Perception, etc.) and the item drop chance subtotal is increased by 1%."

[W] Unchecking reverses the transaction: "If a completed Daily is unchecked, it returns to its normal color, the streak counter decreases by one, and the player loses the experience points, gold and mana they received when they first checked off that Daily."

### Parameters and limits

| Element           | Stated value                                     | Source |
| ----------------- | ------------------------------------------------ | ------ |
| Increment         | +1 per completed scheduled day                   | [W]    |
| Reset             | 0 if still incomplete at Cron on a scheduled day | [W]    |
| Not-scheduled day | no loss; completing still adds                   | [W]    |
| Streak bonus      | 1% of the Daily's value per streak day           | [W]    |
| Drop bonus        | +1% drop chance subtotal per streak day          | [W]    |
| Uncheck           | streak -1 and rewards reversed                   | [W]    |

### Edge cases

- [W] Streak bonus compounds with Perception, so a long streak plus a Perception build compounds twice.
- [W] A streak is per task, not per player: a player can hold dozens of independent streaks at different counts.
- [W] Unchecking is a full rollback of that day's XP, Gold and Mana, not just the streak.
- [U] Whether the 1% bonus is linear without cap is not stated; no cap is documented on the page read.
- [U] Whether a streak survives a pause-damage day is not stated on these pages.

## 6. Cron and the custom day start

Source: `https://habitica.fandom.com/wiki/Cron` [W]; `https://habitica.com/static/faq` [V] for the shared-task consequence.

### Behaviour as stated

[W] "Cron occurs when a player's account interacts with the game for the first time each day after the player's Custom Day Start time, which is midnight by default. The Day Start time is in the player's own time zone."

Cron is not a scheduler tick [W]: "Cron does not occur exactly at the Day Start time unless the player's account happens to be active in Habitica at that time." A "Record Yesterday's Activity" screen appears for missed scheduled Dailies, and cron runs when the player presses "Start My Day".

Time zone changes are a documented failure mode [W]: "When your time zone changes due to either travel or the start or end of Daylight Saving Time, Cron might occur at an unexpected time or might occur twice in one day", with the recommendation to Rest in the Inn across the change. Running two devices with different time zones makes cron "occur at the wrong time every day and/or occur more than once every day" [W].

Shared tasks inherit one clock [V]: "Shared tasks will reset at the same time for everyone to keep the shared task board in sync. This time is visible on the shared task board and is determined by the Group Plan leader's day start time. Because shared tasks reset automatically, you will not get a chance to complete yesterday's uncompleted shared Dailies when you check in the next morning."

### Parameters and limits

| Element           | Stated value                             | Source |
| ----------------- | ---------------------------------------- | ------ |
| Default day start | midnight, player's own time zone         | [W]    |
| Custom day start  | settable per player                      | [W]    |
| Cron trigger      | first interaction after day start        | [W]    |
| Catch-up screen   | Record Yesterday's Activity              | [W]    |
| Shared task reset | leader's day start, same for all members | [V]    |
| DST / travel      | may shift or double cron                 | [W]    |

### Edge cases

- [W] A player who does not open the app for three days runs cron once on return, not three times - the "yesterday" screen covers one day.
- [W] Two devices in different time zones can double-charge a day.
- [V] A member whose own day start differs from the leader's loses the chance to finish yesterday's shared dailies.
- [U] Whether a custom day start can be set to an hour that makes "yesterday" span two calendar dates is not stated.

## 7. Parties, quests and boss damage

Sources: `https://habitica.com/static/faq` [V], `https://habitica.fandom.com/wiki/Dailies` [W].

### Behaviour as stated

Quests require a Party, and a party can be a solo adventure [V]. Two quest kinds [V]: "You'll either build up damage against a monster if you're taking on a Boss Quest, or have a chance to find items if you're taking on a Collection Quest. All pending progress is applied the next day."

Boss damage is collective and bidirectional [W]: completed dailies "deal damage to the boss"; incomplete dailies "will cause damage to the player and their party unless the player is in the inn."

Resting in the Inn is the shared escape hatch [W]/[V]: it prevents damage and streak loss for the resting player, and the FAQ's pause-damage note states a paused player "will still take damage from your Party member's missed Dailies" [V].

Group Plans add a shared task board with roles and assignment [V]: "member roles, status view, and task assigning", and the vendor suggests using "task color on the team board to judge the average completion rate of tasks" [V].

### Parameters and limits

| Element                   | Stated value                                        | Source  |
| ------------------------- | --------------------------------------------------- | ------- |
| Party required for quests | yes; solo party allowed                             | [V]     |
| Boss quest                | damage accumulates from completed dailies           | [V]/[W] |
| Collection quest          | chance to find items                                | [V]     |
| Progress application      | next day                                            | [V]     |
| Missed dailies            | damage to self and party                            | [W]     |
| Inn                       | prevents own damage and streak loss                 | [W]     |
| Group Plan board          | shared tasks, roles, assignment, leader's day start | [V]     |

### Edge cases

- [V] Progress is applied the next day, so a quest cannot complete mid-session.
- [W] A member's missed dailies damage the whole party, which makes one person's failure a shared cost - a social pressure mechanic, not just a personal one.
- [V] Pausing your own damage does not stop party damage from others, so the pause is not an opt-out from the social cost.
- [U] How much damage a boss deals per missed daily is not stated on the pages read.
- [U] Whether a player can leave a party mid-quest, and what happens to accumulated damage, is not stated.

## 8. Dedup against A4 (Brilliant)

I hold A4, so this is an actual comparison, not an assertion.

- **Streaks: overlap, different mechanic.** A4 owns Brilliant's rule (3 problems or a full concept in a day, charge cap 2, charges preserve without extending, count resets to 0). Habitica adds what A4 does not have: a per-task streak, a 1% value bonus and +1% drop chance per streak day, and a full rollback of rewards on uncheck. Do not double-count "streaks exist"; the new material is the multiplier and the per-task scope.
- **Leaderboards/leagues: A4 owns it.** Brilliant's weekly league of 30 with a fixed UTC boundary and 10 named levels is already credited in A4. Habitica's Parties, Guilds and Challenges are social structures, not ranked cohorts; I claim nothing here as a leaderboard mechanic.
- **XP: A4 owns the economy.** Brilliant's XP weighting, same-day anti-farm rule and weekly reset are A4's. Habitica's XP is per-task value with a level curve and no weekly reset; that contrast is the only new thing, and it is thin.
- **Mastery: A4 owns the assessment ladder.** Habitica has no mastery model; nothing to credit.
- **Genuinely new in this chunk:** HP as a loss currency with a death penalty stack; stats that change reward rates; classes with mana-priced skills that can nullify penalties; cron with a per-player custom day start and its DST/dual-device failure modes; party boss damage that socialises one member's failure; a shared task board pinned to the leader's day start.

## 9. Proposed place in our app (design only)

[INF] Design proposal. Not source fact, not authority to implement. Habitica's code was not read (GPL).

Screens:

- **Task row** showing its value as a colour band plus the numeric reward it will pay, because the vendor encodes reward in colour alone and colour alone is not accessible or auditable.
- **Health panel** with HP, the next damage event, and a priced heal ("15 HP for 25 Gold"), so a loss is always recoverable by a known amount of effort.
- **Death dialog** that lists exactly what will be lost before it happens (level, a stat point, all Gold, one equipment piece) - the vendor's own list, shown in advance rather than after.
- **Streak badge** on a task showing count and the current bonus ("+12% value, +12% drop chance"), with the uncheck rollback spelled out.
- **Day start setting** with the timezone shown next to it and a warning when the device timezone differs from the account timezone.
- **Party quest panel** showing each member's contribution and whether a member's pause protects the group (it does not).

Data model (proposal):

- `task` (`kind` habit|daily|todo|reward, `value`, `direction` +/-), `task_streak` (`task_id`, `direction`, `count`, `last_qualified_day`).
- `character` (`hp`, `max_hp`, `xp`, `level`, `gold`, `mana`, `stats{str,int,con,per}`, `stat_points_unspent`), `death_event` (`at`, `level_lost`, `stat_lost`, `gold_lost`, `item_lost`).
- `day_start` (`learner_id`, `local_time`, `timezone`, `last_cron_at`), `cron_event` (`at`, `trigger` interaction|manual, `days_covered`).
- `party`, `quest` (`kind` boss|collection, `boss_hp`, `damage_log`), `quest_contribution` (`member_id`, `damage`, `applied_at`), `pause_state` (`learner_id`, `from`, `to`, `scope` personal|party).
- `streak_bonus` computed as a function of count, stored with the rate version so a rate change does not silently rewrite history.

API needs (proposal):

- `POST /cron/run` idempotent per (learner, day_key) and returning the days covered, so a dual-device day cannot double-charge.
- `POST /tasks/{id}/uncheck` returning the reversed amounts, not just the new state.
- `POST /quests/{id}/contribute` applied on the next cron, with a pending total visible meanwhile.
- `GET /character/death_preview` listing what death would cost right now.

## 10. Acceptance criteria (unexecuted - no test was run)

Grounded in the cited pages. None were run.

Tasks and economy

- [ ] A positive Habit grants Gold and XP; a negative Habit costs HP.
- [ ] A redder task pays more than a paler one.
- [ ] Gems can be bought with Gold only on a subscriber account.
- [ ] The Armoire costs 100 Gold and returns a random reward.

Health and death

- [ ] A Health Potion restores 15 HP for 25 Gold.
- [ ] Level-up restores full HP.
- [ ] Reaching 0 HP costs a level, a stat point, all Gold and one equipment piece.
- [ ] Pause Damage stops HP loss from missed Dailies.
- [ ] A paused player still takes damage from party members' missed Dailies.

Stats and classes

- [ ] One stat point per level, capped at 100 points.
- [ ] Constitution does not reduce boss damage.
- [ ] Class choice unlocks at level 10, with an opt-out.
- [ ] A class change costs 3 Gems, keeps the level and reallocates points.
- [ ] Orb of Rebirth costs 6 Gems at level 50 and is free at 100.

Streaks and cron

- [ ] A completed scheduled Daily increments its streak by one.
- [ ] An uncompleted scheduled Daily resets its streak to 0 at cron.
- [ ] An unscheduled day neither loses nor blocks the streak.
- [ ] Unchecking a Daily reverses that day's XP, Gold and Mana.
- [ ] Cron runs on first interaction after the custom day start, not at a fixed tick.
- [ ] A timezone change can cause cron to run twice in a day.

Parties and quests

- [ ] Quest progress is applied on the next day, not immediately.
- [ ] A missed Daily damages the party in a boss quest unless the player is in the Inn.
- [ ] Shared task boards reset at the Group Plan leader's day start for every member.

## 11. Unknowns, limits, counts

- Arabic and RTL: [U] nothing here claims RTL or Arabic behaviour; all pages read are English and no interface was opened.
- [U] The community wiki is the only source for streaks, cron and level detail. The vendor FAQ does not document those mechanics, so a wiki error would propagate into this chunk. Every such line is marked [W].
- [U] Not established: the task-value formula, damage-per-missed-daily numbers, mana costs and caps, drop rates, the XP curve, and whether the 1% streak bonus is capped.
- One documented vendor/wiki conflict on the death stat penalty (section 2), reported rather than resolved.
- No version pin available beyond the retrieval date, 29 Nov 2026.
- Raw counts for this file: 12 top-level sections including the evidence-status header; 0 blockquoted lines (vendor and wiki wording is inline-quoted); 8 parameter tables; 23 acceptance checkboxes, all unexecuted. Raw figures for this file only, not a distinct-content count against any other file.

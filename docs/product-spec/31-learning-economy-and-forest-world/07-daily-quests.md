# 31.07 Daily quests

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in the quest generator in `packages/core/src/motivation.ts`, the quest route, and the daily quest repository functions it calls.

Boundary with area 19: PLN-241 in `19-study-planning/15-goals-motivation-and-streaks.md` owns the planner-facing quest rules (a skipped quest has no penalty, the dose never exceeds the user's own per-day ceiling, the set is stable within a local day). This file documents the generator and the completion contract as built and cites PLN-241 rather than restating those rules.

### ECO-701 Three quests a day: reviews, a lesson or a focus block, and a habit

- **Parent / sub-features:** area 31. Children ECO-702 (determinism), ECO-703 (dose).
- **What it does:** A day's quest set is always three items: a review target, a middle item that is either a lesson or a focus block, and a habit check-in.
- **Rules and edge cases:**
  - 1. The item types are reviews, lesson, focus and habit.
  - 2. The middle item is a lesson on some days and a focus block on others, never both.
  - 3. Each item carries a type, a label, a target, a progress count and a done flag.
  - 4. Progress and done are created at zero and false; the server fills live progress when it reads the set.
  - 5. A habit quest needs at least one active habit to have a target above one; with no habits the target stays one.
  - 6. The set is generated on read, so a learner who opens the app at midnight gets a new set without a job running.
- **Data:** the daily quest row.
- **API and events:** the quest read route.
- **UI:** the quest panel on the motivation page.
- **Repo placement:** the quest generator and the quest repository.
- **Dependencies:** ECO-702.
- **Acceptance:**
  - [ ] A generated set has exactly three items.
  - [ ] The middle item is a lesson or a focus block, never both.
  - [ ] Progress starts at zero.
- **Test plan:** generator tests over several dates.
- **Sources:** repo verified at bc8b076: the generator's return shape.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** labels are translated text; the list mirrors.

### ECO-702 The same date and inputs always produce the same quests

- **Parent / sub-features:** ECO-701.
- **What it does:** The generator hashes the date key into an integer and uses that integer to pick labels and to choose the middle item. This entry states the mechanism; the stability requirement itself is PLN-241's.
- **Rules and edge cases:**
  - 1. The hash is the only source of variety: there is no random call, and the same date and the same inputs give identical items, which the module's tests assert.
  - 2. The hash is a simple string hash over the day key, not a cryptographic one.
  - 3. The middle item alternates on the hash's parity, which is the module's stated way of getting variety without randomness.
  - 4. Labels are drawn from three fixed lists, one per quest kind, indexed by the hash.
  - 5. Because the inputs include the due count and the habit count, the targets can change during a day while the labels and the middle item stay put.
  - 6. The date key is taken in the caller's day bucket, so the same moment can be two different days for two learners.
- **Data:** the daily quest row.
- **API and events:** the quest read route.
- **UI:** the quest panel.
- **Repo placement:** the generator.
- **Dependencies:** ECO-902.
- **Acceptance:**
  - [ ] Two calls with the same date and inputs are identical.
  - [ ] The hash has no random source.
  - [ ] Labels come from the fixed lists.
- **Test plan:** a determinism test across repeated calls and a variety test across dates.
- **Sources:** repo verified at bc8b076: the generator and its documented test.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** labels are text; the day bucket follows the client offset.

### ECO-703 The review target follows the backlog up to a dose ceiling

- **Parent / sub-features:** ECO-701.
- **What it does:** The review quest asks for the number of cards due, capped by a dose ceiling, or a starter dose of half the ceiling when nothing is due.
- **Rules and edge cases:**
  - 1. The default ceiling is twenty reviews.
  - 2. The ceiling can be scaled by the learner's attention style: twelve for a sprint style, twenty-five for a sustained style and eighteen for a variable style, with twenty as the fallback when no profile exists.
  - 3. The dose has a floor of five, so a profile cannot set a target below that.
  - 4. With nothing due the target is half the dose, rounded and floored at five, which is ten at the default.
  - 5. The target is a minimum of the due count and the dose, so a small backlog asks for the whole backlog.
  - 6. The ceiling exists so a large backlog stays achievable, which the module states in a comment.
- **Data:** the daily quest row and the learner profile.
- **API and events:** the quest read route.
- **UI:** the review quest card.
- **Repo placement:** the generator.
- **Dependencies:** ECO-702.
- **Acceptance:**
  - [ ] With five due and the default dose, the target is five.
  - [ ] With fifty due, the target is twenty.
  - [ ] With nothing due, the target is ten.
- **Test plan:** generator tests at zero, five and fifty due, and per attention style.
- **Sources:** repo verified at bc8b076: the dose arithmetic.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** numbers render in the reader's convention.

### ECO-704 The middle quest alternates between a lesson and a focus block

- **Parent / sub-features:** ECO-701.
- **What it does:** On even hashes the middle item is a lesson with a target of one; on odd hashes it is a focus block whose target is the learner's session length in minutes.
- **Rules and edge cases:**
  - 1. The lesson target is fixed at one lesson.
  - 2. The focus target comes from the learner's session minutes setting and has a floor of five.
  - 3. The label is drawn from a lesson list or a focus list depending on the branch, using the hash modulo three.
  - 4. So roughly half the days ask for a lesson and half for a focus block, without a schedule.
  - 5. The focus quest and the focus timer are the same activity, so completing the block satisfies both the quest and the coin rule.
  - 6. The lesson quest does not check which lesson, only that one was completed.
- **Data:** the daily quest row and the settings.
- **API and events:** the quest read route.
- **UI:** the middle quest card.
- **Repo placement:** the generator.
- **Dependencies:** ECO-701.
- **Acceptance:**
  - [ ] A lesson day has a target of one.
  - [ ] A focus day uses the session minutes with a floor of five.
  - [ ] Both branches use their own label list.
- **Test plan:** generator tests over an even and an odd date.
- **Sources:** repo verified at bc8b076: the middle-item branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** labels are translated text.

### ECO-705 The habit quest asks for up to three check-ins

- **Parent / sub-features:** ECO-701.
- **What it does:** The habit quest's target is the number of active habits capped at three, and at least one.
- **Rules and edge cases:**
  - 1. A learner with one habit is asked for one check-in.
  - 2. A learner with five habits is asked for three.
  - 3. A learner with no habits is still asked for one, which is the module's way of keeping the quest present.
  - 4. The label comes from a habit list indexed by the hash shifted right by three bits, so it varies independently of the review label.
  - 5. The quest does not name which habits, so any check-in counts.
  - 6. The cap at three keeps the daily set achievable for a learner with many habits.
- **Data:** the daily quest row.
- **API and events:** the quest read route.
- **UI:** the habit quest card.
- **Repo placement:** the generator.
- **Dependencies:** ECO-701.
- **Acceptance:**
  - [ ] One habit gives a target of one.
  - [ ] Five habits give a target of three.
  - [ ] No habits still gives a target of one.
- **Test plan:** generator tests at zero, one and five habits.
- **Sources:** repo verified at bc8b076: the habit arithmetic.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** labels are translated text.

### ECO-706 Completing an item is by index, and the reward pays once

- **Parent / sub-features:** ECO-701.
- **What it does:** AS-BUILT — a completion request names an item by its position in the day's set. When the last item is marked, a guarded flag pays the quest experience exactly once. This is a named divergence from PLN-241 in area 19, which says a quest completion records the underlying action and not a separate quest completion; the shipped code keeps a daily quest row with that flag, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The route validates the index as a non-negative whole number.
  - 2. An index beyond the set is refused with a bad-request status; a day with no set is refused as not found.
  - 3. The paid-once guarantee is a guarded flag on the quest row, so a repeated completion request does not pay again.
  - 4. The response carries the items, the all-done flag and the experience awarded, which is zero on a repeat.
  - 5. The experience amount comes from the reward table under the quest source.
  - 6. The completion is a single write path, so two taps in quick succession cannot both pay.
- **Data:** the daily quest row and the experience table.
- **API and events:** the quest completion route.
- **UI:** the quest checkboxes.
- **Repo placement:** the quest route and the quest repository.
- **Dependencies:** ECO-203.
- **Acceptance:**
  - [ ] A negative index is refused.
  - [ ] An index past the set is refused with a bad-request status.
  - [ ] Completing the set twice pays once.
- **Test plan:** route tests for both refusals and a double-completion test.
- **Sources:** repo verified at bc8b076: the quest route and its repository calls.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-707 Completing the set emits an event keyed by the date

- **Parent / sub-features:** ECO-706.
- **What it does:** When the completion request is the one that flips the paid flag, the route emits a quest-completed event whose identifier is the day's date.
- **Rules and edge cases:**
  - 1. The event is emitted only when the awarded amount is above zero, so a repeat does not emit.
  - 2. The identifier is the date string, which makes the event idempotent per day by construction.
  - 3. The route loads the plugin registry before emitting, because the handlers must be registered first; the source comments say so.
  - 4. The event fires after the write, so a subscriber sees a committed state.
  - 5. This area does not enumerate the subscribers; it only states the emission.
  - 6. A failed write means no event, which keeps the event honest.
- **Data:** the daily quest row.
- **API and events:** the quest-completed event.
- **UI:** any celebration driven by the event.
- **Repo placement:** the quest route.
- **Dependencies:** ECO-706.
- **Acceptance:**
  - [ ] The event carries the date as its identifier.
  - [ ] A repeat completion emits nothing.
  - [ ] The plugin registry is loaded before emission.
- **Test plan:** route test with a subscribed spy.
- **Sources:** repo verified at bc8b076: the quest route.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-708 Quests pay experience and nothing else

- **Parent / sub-features:** ECO-706.
- **What it does:** Completing the day's quests pays fifty experience and nothing else: no coins, no streak extension, no unlock. The amount is a row in the points table that PLN-244 already cites; what this entry adds is what a completion does not do.
- **Rules and edge cases:**
  - 1. The quest source in the reward table is fifty, the third largest amount after a course and an achievement. PLN-244 owns the statement that points come from this table.
  - 2. No ledger row is written on completion, so a quest cannot earn coins directly.
  - 3. Streak extension comes from the activity that satisfied the quest, not from the completion itself.
  - 4. No item or unlock is granted.
  - 5. The quest row stores the day, the items and the paid flag; it does not store a coin amount.
  - 6. This keeps the coin economy tied to verified study and the quest layer tied to habit formation.
- **Data:** the daily quest row and the experience table.
- **API and events:** the quest completion route.
- **UI:** the quest panel.
- **Repo placement:** the quest route and the reward table.
- **Dependencies:** ECO-203.
- **Acceptance:**
  - [ ] Completing the set writes no ledger row.
  - [ ] The award is fifty experience.
  - [ ] No unlock is granted.
- **Test plan:** completion test asserting an empty ledger delta.
- **Sources:** repo verified at bc8b076: the quest route and the reward table.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

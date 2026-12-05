# 10.90 New-card introduction order

Header: repo read at branch head `f166eae3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns which unseen card a deck introduces next: in the order it was added or at random, per deck. Intake volume is DKC-004's family; shuffling review order is `04-review-session-and-card-state.md`'s session seam; the deck list's visual order is `87-ordering-the-deck-list.md`, an unrelated surface.

Read in the tree before writing:

- `packages/db/src/schema.ts` (`decks`, line 93) for the settings shape

### NIO-001 A deck introduces new cards in added order or at random, and the choice is the deck's

- **Parent / sub-features:** DKC-004. Children NIO-001.1 (the setting), NIO-001.2 (the queue).
- **What it does:** Each deck states how its unseen cards are picked: oldest-added first, the default, or at random on each pick.
- **Rules and edge cases:**
  - 1. Added order is the default because course material is usually authored in teaching order, and random is the choice for vocabulary and fact decks where order teaches nothing.
  - 2. Added order means the card's position in the note's insertion sequence, stable across syncs, because a queue that shuffles itself on every device is random with extra steps.
  - 3. Random draws uniformly from the unseen pool at introduction time, not from a shuffled list made once, because a frozen shuffle goes stale as new cards arrive.
  - 4. A card placed by hand (the rescheduling family, 51's seam) or reintroduced after a reset (49's family (RST-001)) leaves the queue and follows its new state; the setting governs only unseen cards.
  - 5. Changing the setting changes the next pick onward and never reorders already-introduced cards, because study history is not a queue.
  - 6. The deck picker for a shared deck (DKC-007's family) carries the setting with the deck; the subscriber can change their own copy's setting, because intake order is study preference, not content.
  - 7. A filtered review built on "new cards" (SCH-006's family) follows the deck's setting per source deck, because a study session should not quietly re-teach in a different order than the deck promised.
  - 8. A test asserts added order is stable across two devices syncing the same deck.
- **Data:** a `new_card_order` enum on deck settings (`new` column, default `added`, migration 092).
- **API and events:** none; the introduction query reads the setting.
- **UI:** a two-option row in deck settings next to the intake cap.
- **Repo placement:** the pick in the new-card query beside the cap enforcement (`packages/core` study lane, `new` branch); the setting row in `apps/web` (`new`).
- **Dependencies:** DKC-004; 51's and 49's families; DKC-007's family; SCH-006.
- **Acceptance:**
  - [ ] Both orders work; added order is stable across syncs; changes never touch history.
  - [ ] Hand-placed and reset cards leave the queue.
- **Test plan:** a sync-stability test; a setting-change scope test; a random-draw distribution smoke test.
- **Sources:** our design; both orders are the ordinary choices every flashcard tool offers.
- **Baseline:** [ ] verify the new-card query's current ordering before branching it.
- **Arabic and RTL:** the two option labels are plain Arabic; nothing directional.

### NIO-002 The queue tells the truth about what is next only in added order

- **Parent / sub-features:** NIO-001.
- **What it does:** A deck in added order can preview its next unseen cards; a random deck shows only the count, because previewing a random pick is a lie about randomness.
- **Rules and edge cases:**
  - 1. The preview in added order shows the next few cards in queue order, read-only, because looking ahead is how a learner decides to keep going.
  - 2. In random order the surface shows the unseen count and nothing else, because naming a "next card" the draw might not pick teaches the learner to distrust the tool.
  - 3. Neither preview offers a skip-this-card action; skipping ahead of introduction is a reschedule (51's family) and lives there, because two doors to the same act confuse both.
- **Data:** none.
- **API and events:** none.
- **UI:** the preview list or the count, per the setting.
- **Repo placement:** the preview in the deck screen (`new`).
- **Dependencies:** NIO-001; 51's family.
- **Acceptance:**
  - [ ] Added order previews; random shows the count only; no skip door here.
- **Test plan:** a per-setting render test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the preview list mirrors in RTL.

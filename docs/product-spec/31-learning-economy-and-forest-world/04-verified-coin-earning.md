# 31.04 Verified coin earning

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/world/verification.ts` (132 lines) and the two verify routes under `apps/web/src/server/handlers/world/verify/`.

### ECO-401 Only two routes mint coins, and both verify first

- **Parent / sub-features:** area 31. Children ECO-402 (review rule), ECO-405 (focus rule).
- **What it does:** AS-BUILT — Coins are earned from a verified review and a verified focus block. Each route checks the evidence, then writes a ledger row. PLN-244 states that no reward has a wallet or a spendable balance; the repository mints into one. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The review route checks a duration floor, a rating range and a five-minute cap before awarding.
  - 2. The focus route checks a completion flag, a duration target and a heartbeat count.
  - 3. A failed check returns a reason and mints nothing.
  - 4. The verification module is pure: it takes numbers and returns a verdict with a coin amount, and the route performs the write.
  - 5. The module's header states the three intents: authentic retrieval time, burst limits against automation, and genuine focus heartbeats.
  - 6. No other surface in this area writes a positive amount under an earning reason.
- **Data:** the ledger table.
- **API and events:** the two verify routes.
- **UI:** the coin toast after a review or a focus block.
- **Repo placement:** the verification module and the two routes.
- **Dependencies:** ECO-306.
- **Acceptance:**
  - [ ] Both routes call the verifier before writing.
  - [ ] A failed verdict writes no row.
  - [ ] No other route writes an earning reason.
- **Test plan:** route tests for a pass and a fail on each side; a static check of earning writers.
- **Sources:** repo verified at bc8b076: the verification module and both routes.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-402 A review pays one, two or three by grade, after a 1.5 second floor

- **Parent / sub-features:** ECO-401.
- **What it does:** AS-BUILT — A review earns one coin on the hardest grade, two on a good grade and three on an easy grade, provided the card was on screen for at least fifteen hundred milliseconds and the grade is one of the four valid ones. PLN-244 states that no reward has a wallet or a spendable balance; the repository mints into one. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The floor is a constant of fifteen hundred milliseconds.
  - 2. A faster review is refused with a message naming the elapsed time and the threshold.
  - 3. A grade outside one to four is refused with a message naming the grade.
  - 4. The three amounts are fixed per grade; there is no duration scaling above the floor.
  - 5. The floor is the anti-automation rule: a script that answers instantly earns nothing.
  - 6. The verdict carries the amount to award, so the route does not decide it.
- **Data:** the ledger table.
- **API and events:** the review verify route.
- **UI:** the review toast.
- **Repo placement:** the verification module.
- **Dependencies:** ECO-301.
- **Acceptance:**
  - [ ] A review at fifteen hundred milliseconds passes.
  - [ ] A review below the floor is refused with the elapsed time named.
  - [ ] An invalid grade is refused.
- **Test plan:** unit tests at the boundary, one millisecond below, and per grade.
- **Sources:** repo verified at bc8b076: the review verifier.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-403 Reviews are capped at thirty-five coins per five minutes

- **Parent / sub-features:** ECO-402, ECO-307.
- **What it does:** AS-BUILT — The verifier receives the coins already earned from reviews in the last five minutes and refuses once the total reaches thirty-five. Below the cap it awards the grade's amount, trimmed so the window never exceeds the cap. PLN-244 states that no reward has a wallet or a spendable balance; the repository mints into one. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The cap is a constant of thirty-five.
  - 2. The check is on the running total at or above the cap, so the last review that fits is trimmed rather than refused.
  - 3. A trimmed award can be one or two coins instead of three.
  - 4. The window is read from the ledger, so the verifier itself stays pure.
  - 5. Focus earnings do not count toward this cap.
  - 6. The trim is what keeps the cap exact; without it a review could push the window over.
- **Data:** the ledger table.
- **API and events:** the review verify route.
- **UI:** a message when the cap is reached.
- **Repo placement:** the verification module and the windowed read.
- **Dependencies:** ECO-307.
- **Acceptance:**
  - [ ] At thirty-four coins in the window, a three-coin review awards one.
  - [ ] At thirty-five, the review is refused.
  - [ ] Focus earnings do not reduce the review allowance.
- **Test plan:** unit tests at thirty-three, thirty-four and thirty-five.
- **Sources:** repo verified at bc8b076: the review verifier's cap branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-404 The cap is per learner and per sliding window

- **Parent / sub-features:** ECO-403.
- **What it does:** AS-BUILT — The window is the five minutes before the current moment, not a fixed quarter-hour, and it is read for one learner. PLN-244 states that no reward has a wallet or a spendable balance; the repository mints into one. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. Because the window slides, capacity returns gradually rather than at a boundary.
  - 2. A burst that ends just before the boundary can be followed by another burst as the old rows age out.
  - 3. The read filters on the review reason and positive amounts, so a purchase cannot consume the allowance.
  - 4. The read has no index hint and no caching; it is a query per review.
  - 5. There is no daily cap above the five-minute one, so a long session can earn steadily.
  - 6. Nothing ties the cap to a device or a session, only to the learner.
- **Data:** the ledger table.
- **API and events:** the windowed read.
- **UI:** none.
- **Repo placement:** the ledger repository.
- **Dependencies:** ECO-307.
- **Acceptance:**
  - [ ] The window is relative to the current time.
  - [ ] The read is scoped to one learner.
  - [ ] No daily cap exists.
- **Test plan:** repository test with rows just inside and just outside the window.
- **Sources:** repo verified at bc8b076: the windowed read.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-405 A focus block pays a coin a minute plus a depth bonus

- **Parent / sub-features:** ECO-401.
- **What it does:** AS-BUILT — A completed focus block earns one coin per whole minute actually focused, plus fifteen when the plan was fifty minutes or longer and plus five when it was twenty-five or longer. PLN-244 states that no reward has a wallet or a spendable balance; the repository mints into one. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The bonus is chosen by the planned length, while the base is paid on the actual minutes, so a short actual session with a long plan earns the bonus but few base coins.
  - 2. A plan of exactly fifty gets fifteen; a plan of exactly twenty-five gets five.
  - 3. A plan below twenty-five gets no bonus.
  - 4. The whole-minute floor means fifty-nine seconds pays nothing on the base.
  - 5. The bonus is not scaled by the number of blocks; each block is judged on its own.
  - 6. The verdict names the verified minutes in its reason, which is what the interface shows.
- **Data:** the ledger table.
- **API and events:** the focus verify route.
- **UI:** the focus toast.
- **Repo placement:** the verification module.
- **Dependencies:** ECO-406.
- **Acceptance:**
  - [ ] A thirty-minute block pays thirty plus five.
  - [ ] A fifty-minute block pays fifty plus fifteen.
  - [ ] A twenty-minute block pays no bonus.
- **Test plan:** unit tests at twenty, twenty-five, thirty and fifty planned minutes.
- **Sources:** repo verified at bc8b076: the focus verifier's payout branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-406 A focus block must finish, reach ninety percent and keep heartbeats

- **Parent / sub-features:** ECO-405.
- **What it does:** AS-BUILT — Three checks guard the focus payout: the session must end without an early exit, the actual seconds must reach ninety percent of the planned time, and the heartbeat count must be at least one per seventy-five seconds once the session passes two minutes. PLN-244 states that no reward has a wallet or a spendable balance; the repository mints into one. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The ninety percent rule allows a small overrun margin, so a session that ends slightly early still pays.
  - 2. The heartbeat check only applies at two minutes or longer, so very short blocks are judged on duration alone.
  - 3. The expected heartbeat count is the actual seconds divided by seventy-five and floored, so a four-minute session expects three.
  - 4. An exit flag of false is refused with the message that the session was exited or interrupted early.
  - 5. The checks run in a fixed order: exit, duration, heartbeats. A session failing two is reported on the first.
  - 6. The heartbeat evidence comes from the client, so this check raises the cost of faking a session rather than proving one.
- **Data:** the ledger table.
- **API and events:** the focus verify route.
- **UI:** the refusal message.
- **Repo placement:** the verification module.
- **Dependencies:** ECO-401.
- **Acceptance:**
  - [ ] An early exit is refused regardless of duration.
  - [ ] A session at eighty-nine percent of plan is refused.
  - [ ] A four-minute session with two heartbeats is refused.
- **Test plan:** unit tests per check and one test with two failures to pin the order.
- **Sources:** repo verified at bc8b076: the focus verifier.
- **Baseline:** `[x]` implemented; the client-supplied heartbeat limit is stated.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-407 The two routes record different references

- **Parent / sub-features:** ECO-308, ECO-405.
- **What it does:** AS-BUILT — The review route records the card as its reference, while the focus route records a timestamp-shaped reference rather than a session id. PLN-244 states that no reward has a wallet or a spendable balance; the repository mints into one. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The asymmetry means a review coin row can be traced to a card, while a focus coin row cannot be traced to a specific session row.
  - 2. Nothing enforces one award per reference on either side, so a repeated call for the same card still mints.
  - 3. The review route reads the recent window before writing, so a burst is limited by the cap rather than by the reference.
  - 4. The focus route has no cap, so repeated calls for one finished session would pay repeatedly unless the client is trusted not to send them.
  - 5. This is the sharpest honest gap in the earning side and the spec should say so plainly.
  - 6. A fix would be a uniqueness rule on the reference for the focus reason, and none exists in migration 016.
- **Data:** the reference column.
- **API and events:** both verify routes.
- **UI:** none.
- **Repo placement:** the two routes.
- **Dependencies:** ECO-308.
- **Acceptance:**
  - [ ] A review row's reference identifies the card.
  - [ ] A focus row's reference does not identify a session row.
  - [ ] No uniqueness rule exists on either reason.
- **Test plan:** route tests capturing the written reference on both sides.
- **Sources:** repo verified at bc8b076: both routes' write calls.
- **Baseline:** `[~]` references are recorded but not enforced.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-408 A refusal returns a reason and changes nothing

- **Parent / sub-features:** ECO-401.
- **What it does:** AS-BUILT — When a check fails, the verifier returns an invalid verdict with zero coins and a human-readable reason, and the route writes no row. PLN-244 states that no reward has a wallet or a spendable balance; the repository mints into one. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The reason strings name the measured value and the threshold, which is what makes a refusal explainable.
  - 2. The zero amount is returned explicitly rather than omitted.
  - 3. The route returns the refusal to the caller, so the interface can show it.
  - 4. A refusal does not affect the balance, the level or the streak.
  - 5. A refused review still counts as a review for scheduling and experience, because those are decided elsewhere; only the coin is withheld.
  - 6. The refusal is not logged as a ledger event, so there is no record of attempted farming in this area.
- **Data:** none.
- **API and events:** both verify routes.
- **UI:** the refusal message.
- **Repo placement:** the verification module.
- **Dependencies:** ECO-401.
- **Acceptance:**
  - [ ] A refusal carries zero coins.
  - [ ] No ledger row is written on refusal.
  - [ ] A refused review still earns its experience.
- **Test plan:** route test asserting an empty ledger after a refusal.
- **Sources:** repo verified at bc8b076: the verifier's return shapes and the routes.
- **Baseline:** `[x]` implemented; the absence of refusal logging is stated.
- **Arabic and RTL:** no direction-specific behaviour.

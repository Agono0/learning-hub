# 15.77 Approaching a plan limit

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the warning before the wall: telling the owner a limit is near, before the refusal. The limit table is ENT-001; refusals are ENT-003; the member's ask flow is PLC-001's family.

Read in the tree before writing:

- ENT-003 owns the refusal at the limit; nothing owns the approach. A refusal with no warning is the plan limits' worst review, and this file is the warning.

### ALW-001 The owner sees usage against each hosted limit before it bites, with a stated threshold for the warning

- **Parent / sub-features:** root of 15.77. Children ALW-002 (the warning surfaces), ALW-003 (what the warning never does).
- **What it does:** The billing or limits screen shows each hosted limit with current usage; past a stated fraction of any limit, the workspace is in a stated "approaching" state the owner can see.
- **Rules and edge cases:**
  - 1. Usage is counted by the same function the enforcement uses (ENT-001's one typed table, ENT-003's server check), because a warning computed differently from the refusal cries wolf or stays silent, and both are lies.
  - 2. The approaching threshold is one stated fraction for all limits, in the limit table itself, because a per-limit threshold nobody documented is a knob that drifts.
  - 3. The approaching state names the limit, the current number and the limit, in the workspace language, because "running low on space" without numbers is anxiety marketing.
  - 4. The state recomputes on the events that change usage, not on a timer, because a storage warning that arrives a day after the big import is a post-mortem.
  - 5. A test crosses the threshold and asserts the state with its numbers.
  - 6. A test drops back under and asserts the state clears.
- **Data:** reads ENT-001's table and the usage counters; no new storage.
- **API and events:** the limits read path. Event `plan.limit_approaching`, `plan.limit_recovered`.
- **UI:** the limits section with usage bars and the approaching mark.
- **Repo placement:** core `packages/core/src/billing/limit-warnings.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-001, ENT-003.
- **Acceptance:**
  - [ ] Same counting as enforcement.
  - [ ] One stated threshold.
  - [ ] Numbers in words, event-driven.
- **Test plan:** a crossing test; a recovery test.
- **Sources:** our design.
- **Baseline:** `[ ]` no approaching state exists.
- **Arabic and RTL:** The warning words and numbers are translated and mirrored.

### ALW-002 The warning reaches the owner once per limit per period, in the product and by mail, and names the way forward

- **Parent / sub-features:** ALW-001. Children ALW-002.1 (the cadence), ALW-002.2 (the content).
- **What it does:** On entering the approaching state, the owner gets an in-product notice and one mail through the ordinary mail path; the notice repeats only if the state clears and recrosses.
- **Rules and edge cases:**
  - 1. One notice per limit per continuous approach, per IDO-002's once-plainly discipline, because a daily "you are still almost out of space" is nagging, not information.
  - 2. The notice names the limit, the numbers and the honest ways forward - upgrade, reduce usage, or wait for the reset where the limit resets - matching ENT-003 rule 3's refusal content, because the warning and the refusal should read like the same product wrote them.
  - 3. The mail goes to the owner, with the billing contact copied only where the limit is a billing one (BCT-003's family), because the person who can fix storage is not always the person who pays.
  - 4. The member-facing side stays quiet: members see the refusal when it happens (ENT-003) with its ask flow (PLC-001's family), never a broadcast of the workspace's usage, because the workspace's numbers are the owner's business.
  - 5. A test enters the state and asserts one in-product notice and one mail.
  - 6. A test re-crosses after recovery and asserts one fresh notice.
- **Data:** the per-limit notice state (`new` columns, migration placeholder).
- **API and events:** covered by ALW-001's events; the mail path (MLG-001's family).
- **UI:** the in-product notice and the mail.
- **Repo placement:** core `packages/core/src/billing/limit-warnings.ts` (`new`), tests (`new`).
- **Dependencies:** ALW-001, ENT-003, PLC-001, BCT-003.
- **Acceptance:**
  - [ ] Once per approach, not daily.
  - [ ] Ways forward named.
  - [ ] Members never broadcast to.
- **Test plan:** a cadence test; a re-cross test.
- **Sources:** our design.
- **Baseline:** `[ ]` no warning delivery exists.
- **Arabic and RTL:** The notice and mail are translated with figures per locale.

### ALW-003 The warning never blocks, never throttles and never sells; it informs and it links

- **Parent / sub-features:** ALW-001. Children ALW-003.1 (no behavior change), ALW-003.2 (no pressure design).
- **What it does:** The approaching state changes nothing about what works; every feature runs at full behavior until the actual limit refusal, and the warning's design states this.
- **Rules and edge cases:**
  - 1. No soft limits: nothing slows, degrades or hides before the real refusal, per ENT-006's local-work rule's spirit, because a warning with teeth is a limit in disguise with worse documentation.
  - 2. The warning never uses countdown styling, red-alarm framing or "only X left" pressure language, stated in the design note, because honest numbers inform and pressure copy sells, and we chose inform.
  - 3. The upgrade link in the warning goes to the plain plan screen (PDS-001's family), never a special alarm-branded checkout, because the price of the plan must not depend on how scared the screen made you.
  - 4. The warning is dismissible and stays dismissed for that approach, because the owner who read it owes it nothing further.
  - 5. A test asserts full behavior while approaching and the refusal only at the limit.
  - 6. A test asserts dismissal persists for the approach.
- **Data:** the dismissal state on the notice (ALW-002).
- **API and events:** none new.
- **UI:** the notice's design and its dismiss action.
- **Repo placement:** core `packages/core/src/billing/limit-warnings.ts` (`new`), tests (`new`).
- **Dependencies:** ALW-001, ALW-002, ENT-003, PDS-001.
- **Acceptance:**
  - [ ] No soft-limit behavior.
  - [ ] No pressure copy, by rule.
  - [ ] Dismissal persists.
- **Test plan:** a behavior test; a dismissal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such rules exist.
- **Arabic and RTL:** The dismiss action and copy are translated.

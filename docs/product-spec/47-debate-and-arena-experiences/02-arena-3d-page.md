# 47.2 Review Arena 3D page

Header: repo checked at commit 3f69644 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/arena-3d/page.tsx` (1473 lines, read in full). Folder 30 owns run integrity: issuance, atomic settlement, recomputed outcomes, minting and replay (ARN-101..108) and the guardian, defeat, reward and modifier rules (ARN-201..208). Folder 31 owns every economy number (ECO-201..209, ECO-301..309, ECO-401..408). This file covers only the page surface, which no existing entry describes, and cites those ids instead of restating them.

### DBA-107 Setup gate: deck chips, run length and the honest queue copy

- **Parent / sub-features:** area 47 debate and arena experiences. Children DBA-108..115.
- **What it does:** The setup phase ("Choose your ground") lets the learner pick decks for the run and a run length, and states in plain copy that the queue is the normal weak-first review queue and that grades land in the same review log as a normal session.
- **Rules and edge cases:**
  1. Decks load once from `GET /api/decks`; a failed fetch silently yields an empty list, and while unloaded a Skeleton stands in for the chips.
  2. Each deck chip is a `role="checkbox"` button with `aria-checked`, showing the emoji, name and due count when present; chips toggle independently and an empty selection means the run draws across all due cards.
  3. Run length is a ChipPicker over exactly 5, 10, 15 and 20 challenges, defaulting to 10, with a RunEstimateLine under it fed by the history payload's pace (`sampleRuns`, `medianMsPerCard`).
  4. The gate copy is fixed: picking nothing duels across all due cards, the arena never changes what is due, and grades land in the normal review log.
  5. The Enter button reads "Enter the arena" and switches to "Entering…" while the session request runs.
- **Data:** `decks: DeckInfo[]`, `selectedDeckIds: number[]`, `challengeCount: string`.
- **API and events:** `GET /api/decks`; the session request is DBA-110.
- **UI:** the setup Panel `arena-setup` with chip group, length picker, estimate line and start button.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`; helpers `cardFront`/`cardBack` local to the page.
- **Dependencies:** ARN-208 (the arena is never the default review path); `/api/decks`.
- **Acceptance:**
  - [ ] Chips expose `role="checkbox"` with the correct `aria-checked` per selection.
  - [ ] The length picker offers exactly the four options with 10 preselected.
  - [ ] A failed decks fetch shows the Skeleton-free empty state, not an error.
- **Test plan:** component test of the setup phase: toggle chips, change length, assert the start request query string in DBA-110.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (setup gate lines 693 to 833: deck chips, length ChipPicker, start button line 821).
- **Baseline:** [x] implemented: the gate ships in `apps/web/app/arena-3d/page.tsx`.
- **Arabic and RTL:** The gate copy ('Choose your ground', 'Enter the arena') and the length options are English literals; deck names keep their own script.

### DBA-108 Gate previews: guardian, daily modifier and the weekly trial

- **Parent / sub-features:** DBA-107.
- **What it does:** Before the run starts, the gate previews what the duel will bring: the guardian badge with its tagline, today's modifier badge with its description, and the weekly trial panel with its progress bar.
- **Rules and edge cases:**
  1. The guardian preview computes `guardianForRun(record.stats.runs)` in the browser and reads name and tagline from core `GUARDIANS`; the copy states the server picks by the same rule, so the preview cannot disagree with the issued run.
  2. The boss flag on the preview is true when the chosen length is at least `BOSS_CHALLENGE_THRESHOLD`, rendering the badge in violet.
  3. Today's modifier computes `arenaModifierForDate` over the current ISO date and displays through `ARENA_MODIFIER_INFO` with a sparkle glyph; ARN-206 owns how the modifier is recorded on the run.
  4. The trial panel renders only when the history payload carries a trial: a badge ("This week's trial" or "Trial complete"), the name, `progress / target`, the description, and a ProgressBar clamped by `Math.max(1, target)`.
  5. All previews recompute from the record payload, which refreshes every time the gate is shown (DBA-109).
- **Data:** `record: HistoryPayload | null`; derived `guardianPreview` and `todayModifier` memos.
- **API and events:** none directly.
- **UI:** `guardian-preview`, `modifier-preview` and `arena-trial` blocks inside the setup Panel.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`; core `guardianForRun`, `GUARDIANS`, `arenaModifierForDate`, `ARENA_MODIFIER_INFO`, `BOSS_CHALLENGE_THRESHOLD`.
- **Dependencies:** ARN-205, ARN-206 (modifier and guardian rules).
- **Acceptance:**
  - [ ] The previewed guardian equals `guardianForRun` over the recorded run count.
  - [ ] The trial panel hides when the payload has no trial.
  - [ ] A 15-challenge selection marks the preview as a boss.
- **Test plan:** component test with canned history payloads: assert preview name, boss flag and trial rendering.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (guardian preview line 765, trial panel lines 787 to 796); core `guardianForRun` and `arenaModifierForDate` (read).
- **Baseline:** [x] implemented: the previews ship in `apps/web/app/arena-3d/page.tsx`.
- **Arabic and RTL:** the sparkle glyph is direction-neutral. No other direction-specific behavior.

### DBA-109 Record book: stats, trend, per-deck rows and expandable run detail

- **Parent / sub-features:** DBA-107.
- **What it does:** The gate also shows the arena record book: a six-tile stats grid, an accuracy trend sparkline with its insight line, per-deck breakdown rows, and the five most recent runs, each expandable to its server-recorded round log. The bestiary panel lists all three guardian archetypes with per-guardian records or "Not faced yet."
- **Rules and edge cases:**
  1. The record loads with `GET /api/arena/history` (`limit: 5`) every time the setup phase is shown; a failed fetch yields no record book.
  2. The book renders only when `stats.runs > 0`: runs, win rate, accuracy, best combo, best score and win streak, each rounded for display.
  3. The trend is an SVG polyline over the payload's `trend` points with per-run dots, emerald for victories and rose for defeats, with an `aria-label`; the insight line says accuracy is up, down or steady with `deltaPercent`, suggesting a drill run on the way down.
  4. Per-deck rows show runs, win rate, accuracy and best combo per deck, with the note that a run counts toward every deck it drew cards from.
  5. Expanding a run fetches `GET /api/arena/history/{id}`; rounds render with a card title from `contentFront` (deleted cards read "Card removed from the collection"), a toned grade badge and seconds per round; toggling the same run collapses it.
  6. The bestiary maps warden, colossus and shade from core `GUARDIANS` with `perGuardian` stats when present; the setup Panel also hosts ArenaProgressPanel, NemesisPanel, ArenaExportButtons (disabled at zero runs) and the ArenaCoachMarks coach tour with its reopen button.
- **Data:** `HistoryPayload` (stats, pace, runs, bestRunId, trial, perGuardian, trend, insight, perDeck); `RunDetailPayload` (rounds, cards, scoreSeries).
- **API and events:** `GET /api/arena/history`, `GET /api/arena/history/{id}`.
- **UI:** `arena-record`, `arena-stats`, `arena-trend`, `arena-perdeck`, `arena-recent-runs`, `arena-run-detail`, `arena-bestiary` blocks.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`; panels under `apps/web/src/components/arena/`.
- **Dependencies:** ARN-101 (runs are server-issued records); ECO-803 (arena badge counters feed achievements).
- **Acceptance:**
  - [ ] With zero runs the record book does not render and export buttons are disabled.
  - [ ] Expanding a run shows its round log with the removed-card fallback.
  - [ ] Trend dots color by result.
- **Test plan:** component test with canned history and run detail payloads: assert the six tiles, the expand cycle and the bestiary fallback text.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (record Panel lines 876 to 1056: stats 879, trend 919, per-deck 968, run detail 1016, bestiary 837; history fetches lines 397 and 659).
- **Baseline:** [x] implemented: the record book ships in `apps/web/app/arena-3d/page.tsx`.
- **Arabic and RTL:** the SVG is direction-neutral. No other direction-specific behavior.

### DBA-110 Canvas gating, run start, ghost fetch and keyboard controls

- **Parent / sub-features:** DBA-107.
- **What it does:** Starting a run requests a server-issued session, builds the client mirror of the arena state, optionally fetches the rival ghost series, and moves to the fighting phase. The decorative 3D canvas mounts only outside setup and loading and never for reduced-motion users; the DOM HUD carries the full session either way.
- **Rules and edge cases:**
  1. The session request is `GET /api/arena` with `deckIds` (comma-joined, only when decks are selected) and `limit` (the chosen length); an empty card list returns to setup with the warning "No due cards found for that selection".
  2. The client builds challenges from `cardFront`/`cardBack` over basic, exercise, typein, cloze and mcq content (unknown shapes read "Review item") and creates the mirror with core `createArenaSession(challenges, config, archetype)` using the server-issued config and guardian; the server remains authoritative (ARN-101, ARN-105).
  3. The ghost fetch is fire-and-forget: when the record has a `bestRunId`, its detail's `scoreSeries` becomes the pace line (DBA-111); a failed fetch simply means no ghost today.
  4. The canvas loads via `next/dynamic` with `ssr: false` and a "Summoning the arena…" placeholder; `useReducedMotion()` true means the canvas is never mounted, honoring the motion law.
  5. Entering the fighting phase scrolls the stage under the sticky header so guardian, HUD and controls fit small screens.
  6. Keyboard controls exist only in the fighting phase and never inside inputs: Space or Enter reveals the answer, digits 1 to 4 grade while revealed.
- **Data:** `SessionPayload` (runId, cards, config, guardian, modifier, drill flags); `arena: ArenaState | null`; `ghostSeries`.
- **API and events:** `GET /api/arena`, `GET /api/arena/history/{bestRunId}`.
- **UI:** the stage div `arena-stage`, the session container, keyboard listener.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`; canvas `apps/web/src/ui/ArenaCanvas`.
- **Dependencies:** ARN-101, ARN-105; core `createArenaSession`.
- **Acceptance:**
  - [ ] Reduced-motion users never mount the canvas.
  - [ ] An empty queue returns to setup with the warning and no state change.
  - [ ] Digit keys grade only while revealed and never from inside a text field.
- **Test plan:** component test: start a run over a canned payload, assert the mirror state and phase; keyboard test for reveal and grade guards.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (startSession lines 430 to 466, ghost fetch line 466, keyboard listener lines 389 to 390, canvas placeholder line 66).
- **Baseline:** [x] implemented: run start and gating ship in `apps/web/app/arena-3d/page.tsx`.
- **Baseline note:** the canvas is decorative by design (page header comment); the DOM HUD is the playable surface.
- **Arabic and RTL:** The 'Summoning the arena...' placeholder and the empty-queue warning are English literals; the keyboard controls and the canvas are direction-neutral.

### DBA-111 Fighting HUD: vitals, ghost pace, guardian panel and floaters

- **Parent / sub-features:** DBA-110.
- **What it does:** During a fight the HUD shows four vitals (your HP with a bar, shield charges, combo, score), a ghost pace line against your best run, and the guardian panel: name, badges, round counter, the queue-progress bar, and the ephemeral combat floaters.
- **Rules and edge cases:**
  1. HP renders as `hp/maxHp` over a ProgressBar; the shield tile shows `shield/maxShield charges` or "down"; combo and score read straight from the mirrored state (ARN-201..205 own the mechanics).
  2. The ghost line compares the current score to the best run's cumulative score at the same completed-round index, reading ahead, behind, or dead even; it renders only with a non-empty ghost series.
  3. Guardian badges stack as facts arrive: the cyan modifier badge (with sparkle), the violet Boss badge, the phase badge ("Phase N · name", warning-toned, danger at phase 3) and the danger Enraged badge.
  4. The guardian progress bar is `1 - guardianHp/maxGuardianHp`, the remaining queue rendered as progress; the page states the arena never invents a separate economy (ARN-201 owns the rule).
  5. Floaters are one at a time, auto-clear after 1200 ms, tone-colored (amber crit, rose counter, sky shield, emerald strike), in an `aria-live="polite"` region; a boss phase flip floater wins over ordinary combat feedback because it is rarer.
  6. Floater text comes from the last exchange: dodged strikes land half, counters show HP lost, a held shield says so, and good grades show the damage or CRIT number.
- **Data:** mirrored `ArenaState`; `floater` state; `guardian`, `modifier`.
- **API and events:** none.
- **UI:** `arena-hud`, `guardian-panel`, `arena-floater` blocks.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`.
- **Dependencies:** ARN-201, ARN-202, ARN-203, ARN-204; core `BOSS_PHASE_INFO`.
- **Acceptance:**
  - [ ] The ghost line indexes the series by completed rounds, not by the current round.
  - [ ] A floater disappears within about 1.2 seconds.
  - [ ] Badges appear only when their condition holds in the mirrored state.
- **Test plan:** component test over scripted states: assert tile values, ghost text at round 0 versus later rounds, and floater timeout with fake timers.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (HUD grid line 1058, guardian panel line 1127, floater line 1175 and its timeout lines 366 to 369).
- **Baseline:** [x] implemented: the HUD ships in `apps/web/app/arena-3d/page.tsx`.
- **Arabic and RTL:** HUD tiles are numerals with English labels; floater texts are English literals read by an aria-live region.

### DBA-112 Card, reveal, confidence and grade controls with exchange feedback

- **Parent / sub-features:** DBA-110.
- **What it does:** The fight shows the current challenge's prompt, a "Show answer" reveal, then a confidence picker and four grade buttons. Before the next reveal, the last exchange's feedback shows: a format flavor note and the counter, shield or crit Callout.
- **Rules and edge cases:**
  1. Prompt and answer preserve whitespace; the answer appears only after reveal, and revealing restarts the response timer (`shownAt`).
  2. Confidence is a two-value ChipPicker ("Not sure" / "Sure") with the note that confidence feeds hypercorrection tracking, same as the review queue; grading passes it as 1 or 0.
  3. Grade buttons are Again, Hard, Good, Easy (grades 1 to 4); each shows its scheduling preview text when the card carries `previews` for that grade; all disable during settlement.
  4. The exchange feedback block shows only between a grade and the next reveal: a flavor line from `ARENA_FORMAT_INFO` for typein, cloze or occlusion formats, then exactly one of the danger counter Callout, the cyan shield Callout or the success crit Callout.
  5. The `timeMs` sent with a grade measures from reveal (or from the previous grade) via `performance.now()`, never from page load.
- **Data:** `revealed`, `confident`, `shownAt`; the current challenge and card.
- **API and events:** none directly; grading is DBA-113.
- **UI:** `arena-card`, `arena-reveal`, grade grid `arena-grade-N`, `arena-exchange-feedback`.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`.
- **Dependencies:** ARN-203 (guess and grade rules); ECO-202 (confident correct recall bonus).
- **Acceptance:**
  - [ ] The answer is not in the DOM before reveal.
  - [ ] Grade buttons show previews only when present for that grade.
  - [ ] The flavor note appears only for the three named formats.
- **Test plan:** component test: reveal, pick confidence, grade; assert the recorded timeMs is nonnegative and the feedback block switches per exchange outcome.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (card panel lines 1206 to 1270, grade buttons line 1242, reveal line 1259).
- **Baseline:** [x] implemented: the controls ship in `apps/web/app/arena-3d/page.tsx`.
- **Arabic and RTL:** Card prompt and answer keep the direction of their own script; the confidence and grade buttons are English labels.

### DBA-113 Grading, scene driving and the settle flow with its honest failures

- **Parent / sub-features:** DBA-110.
- **What it does:** Grading applies the grade to the client mirror via core `applyGrade`, drives the decorative scene from the new state, and, when the mirror leaves the fighting status, settles the run on the server. Both failure paths tell the learner exactly what happened to their grades.
- **Rules and edge cases:**
  1. Grading is guarded: it no-ops without a mirror in `fighting` status, a config, or a current challenge; each grade resets reveal, confidence and the timer.
  2. `driveScene` maps the new mirror to the canvas handle: progress, boss phase, shield raise and break, counter, strike with crit flag, enrage, guardian or player defeat; without a handle all of it is skipped.
  3. Settlement sends `{ runId, exchanges: [{ cardId, grade, confidence, timeMs }], bestCombo, result }` from `buildArenaSummary`; ARN-102..108 own validation, atomicity and replay.
  4. With no server-issued run id the page refuses to invent a payload: a danger toast titled "Settlement unavailable" explains there is nothing to settle against, and the results phase shows the no-settlement state (DBA-114).
  5. A failed settlement POST shows a danger toast titled "Settlement failed" explaining that an already-settled run has its grades recorded and that otherwise nothing was scheduled and the run can be retried; settlement state stays null.
  6. Unlocked achievements surface as a success toast listing the badge keys; the weak-card count (grade 2 or lower) is computed here for the drill button (DBA-115).
- **Data:** `settlement: SettlementResponse | null`, `settledRunId`, `weakCount`.
- **API and events:** `POST /api/arena` (settlement).
- **UI:** toasts; phase transitions `fighting`, `settling`, `results`.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`.
- **Dependencies:** ARN-101..108; core `applyGrade`, `buildArenaSummary`.
- **Acceptance:**
  - [ ] Without a run id no POST fires and the toast explains why.
  - [ ] A failed POST leaves `settlement` null and still reaches the results phase.
  - [ ] The settle body carries every exchange with its confidence and time.
- **Test plan:** component test: grade to victory over a scripted mirror; assert the settle body, the achievement toast and both failure paths.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (grade application and driveScene lines 480 to 549, settle function lines 553 to 597).
- **Baseline:** [x] implemented: the flow ships in `apps/web/app/arena-3d/page.tsx`.
- **Arabic and RTL:** The settlement toasts are English literals; the settle payload carries ids and numbers, no display text.

### DBA-114 Results: summary, drill check, round recap with schedule labels

- **Parent / sub-features:** DBA-113.
- **What it does:** The results phase shows the settled outcome: the result badge with the accuracy line, a copyable run summary, the modifier line, the drill comparison when the run was a drill, four stat tiles, achievement badges, a round-by-round recap with per-card schedule labels, and the streak line. Without a settlement it shows an honest EmptyState.
- **Rules and edge cases:**
  1. The XP tile adds `reviewXp` and `summary.xp` (review-side and arena-side experience) as one number; the coins tile shows `+coinsAwarded`; ECO-201..209 and ARN-204 own how those are computed.
  2. Achievement badges strip the `arena_` prefix and render underscores as spaces.
  3. The drill comparison Callout is warning-toned when more cards slipped than improved, success otherwise, and lists improved, steady and slipped counts; ARN-206 owns drill lineage.
  4. Each recap row shows the round number, card title, toned grade badge, optional Crit, Dodged and armor badges, counter HP loss, score delta with seconds, and, when the settlement schedule includes the card, a "to State, due label" suffix whose tooltip names the FSRS state and rep count; due labels read "due now", "in Nm", "in Nh" or "in Nd".
  5. When any grade was 2 or lower, a hint states the missed cards are already rescheduled by FSRS and the queue will bring them back.
  6. With no settlement, the EmptyState says the run finished locally but grades were not recorded, and that the cards are still due; "Back to the gate" resets the page to setup.
- **Data:** `SettlementResponse` (summary, reviewXp, coinsAwarded, achievements, streak, schedule, drill).
- **API and events:** none directly.
- **UI:** `arena-results`, `results-recap`, `recap-schedule`, `results-drill`, `results-streak`.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`; `CopyRunSummary` under `apps/web/src/components/arena/`.
- **Dependencies:** ARN-105, ARN-107, ARN-108; ECO-201..209; FSRS state labels from core.
- **Acceptance:**
  - [ ] The XP tile equals reviewXp plus summary XP.
  - [ ] Schedule suffixes render only for cards present in the settlement schedule.
  - [ ] The no-settlement EmptyState renders instead of the summary when settlement is null.
- **Test plan:** component test with a canned settlement: assert the tiles, one recap row with its schedule label, and the drill Callout tone switch.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (results Panel lines 1273 to 1460, round recap line 1376).
- **Baseline:** [x] implemented: the results phase ships in `apps/web/app/arena-3d/page.tsx`.
- **Arabic and RTL:** the compact due labels are English; numerals are direction-stable. No other direction-specific behavior.

### DBA-115 Rematch and nemesis drill entry points

- **Parent / sub-features:** DBA-113.
- **What it does:** Two drill entry points reuse the run machinery over targeted queues: "Drill the N weak cards" on the results screen rematches the weak cards of the run just settled, and the NemesisPanel on the gate starts a nemesis drill over the learner's historically weak cards.
- **Rules and edge cases:**
  1. The rematch button renders only when the run settled and at least one card graded 2 or lower, and it requests `GET /api/arena?rematch={settledRunId}`.
  2. The nemesis drill requests `GET /api/arena?nemesis=1` from the NemesisPanel callback; it needs no settled run.
  3. A drill that comes back empty (`drillEmpty`, no cards or no run id) returns to setup with a specific warning. For rematch it says no weak cards are left from that run, with nothing to drill. For nemesis it says there are no nemesis cards yet and the learner should finish a few runs first. The code strings carry a dash and more words than this entry quotes.
  4. A started drill rebuilds the session exactly like a normal run (challenges, mirror, guardian, modifier) and clears `settledRunId` and `weakCount`, so a drill can itself settle and offer its own rematch.
  5. A failed drill request returns to setup with "The drill could not be started" and changes nothing else.
- **Data:** `settledRunId`, `weakCount`; the drill branch of `SessionPayload` (`drill`, `drillEmpty`).
- **API and events:** `GET /api/arena?rematch=...`, `GET /api/arena?nemesis=1`.
- **UI:** `arena-drill-weak` button; NemesisPanel on the gate; the loading phase between.
- **Repo placement:** `apps/web/app/arena-3d/page.tsx`; `NemesisPanel` under `apps/web/src/components/arena/`.
- **Dependencies:** ARN-206 (drill lineage); DBA-110 (run start machinery).
- **Acceptance:**
  - [ ] The rematch button appears only with a settled run and weak cards.
  - [ ] Each empty-drill path shows its own warning wording.
  - [ ] A drill run settles like any run and can chain a further rematch.
- **Test plan:** component test: settle with two weak cards, start the drill, assert the request URL and the rebuilt session; cover both empty paths.
- **Sources:** repo verified at 3f69644: `apps/web/app/arena-3d/page.tsx` (drill guard and request lines 605 to 610, drill-weak button line 1461).
- **Baseline:** [x] implemented: both drill entries ship in `apps/web/app/arena-3d/page.tsx`.
- **Arabic and RTL:** The drill button and the three drill warnings are English literals.

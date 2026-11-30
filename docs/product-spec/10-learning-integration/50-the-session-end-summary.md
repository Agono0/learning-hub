# 10.50 The session-end summary

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the screen that closes a review session: what it shows, what it never shows, and where the learner goes next. The session is `04-review-session-and-card-state.md` (SES-001 to SES-010); the stats screen is `12-readiness-forecast-and-stats.md` (STA-001); time comes from `revlog.timeMs`, the only time source (04's rule).

Read in the tree before writing:

- Session data lives in the session's own `revlog` rows; the summary is computed from them at close, so no summary table exists and none is added.
- SES-002's energy bar and SES-010's confidence capture feed their own figures; the summary quotes them, never recomputes them.
- The exam-day screen (`19-exam-day-screen.md`) owns its own closing surface; this file's summary never appears there.

### SUM-001 The summary closes every session with five honest numbers

- **Parent / sub-features:** root of 10.50. Children SUM-002 (what it never shows), SUM-003 (where the learner goes next).
- **What it does:** When a session ends, by finishing the queue or by the learner leaving, a summary shows the cards reviewed, the grades given, the time taken, the new-versus-review split, and what is due next.
- **Rules and edge cases:**
  - 1. The five figures are: cards reviewed, grade distribution, total time (from `timeMs`, never a wall clock), how many were new versus review, and the next due moment.
  - 2. Each figure names its basis in a footnote line, because a number without a definition is a rumor (STA-001's rule applied to the small screen).
  - 3. A session ended after one card still gets its summary, and an empty session gets none, because a summary of nothing is a participation trophy.
  - 4. Cram and pretest sessions get the same summary with the mode named, and cram cards are marked as not-yet-due work, per SES-001's own labelling.
  - 5. The summary is computed at close and not stored; reopening the day's stats (STA-001) is the way back to the figures, stated on the screen.
  - 6. A test ends sessions of each mode and asserts the five figures against fixture rows.
  - 7. A test asserts the one-card summary and the absent empty summary.
  - 8. A test asserts cram cards are labelled.
- **Data:** no new tables; the summary derives from the session's `revlog` rows.
- **API and events:** part of the review route's session close (exists per 04; the summary payload is `new`). No new events.
- **UI:** the summary screen.
- **Repo placement:** core `packages/core/src/review/summary.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** SES-001, SES-002, SES-010, STA-001.
- **Acceptance:**
  - [ ] Five figures, each with its basis.
  - [ ] One-card sessions summarize; empty ones do not.
  - [ ] Modes are named; cram work is labelled.
  - [ ] Nothing is stored; the stats screen is the way back.
- **Test plan:** a per-mode fixture test; an edge-session test.
- **Sources:** our design; `revlog.timeMs` as the only time source was read in 04.
- **Baseline:** `[ ]` no summary screen exists.
- **Arabic and RTL:** The figures and footnotes are translated; numbers use the locale's digits.

### SUM-002 The summary never ranks, never scolds, and never shows a streak on a bad day

- **Parent / sub-features:** SUM-001. Children SUM-002.1 (the tone rules), SUM-002.2 (the privacy rules).
- **What it does:** The summary reports the session and nothing more: no comparison to other days, no judgment words, no streak figure, and no sharing surface.
- **Rules and edge cases:**
  - 1. No comparisons: not to yesterday, not to an average, not to other learners, because a session summary that grades the learner is a second review they never asked for.
  - 2. The words are factual: counts and distributions, never "great" or "weak", because tone is the fastest way to make a learner dread the close of a session.
  - 3. The streak figure lives on the stats screen (STA-002) and is absent here, so a session that broke a streak is not announced at the moment it hurts most.
  - 4. There is no share button and no export of the summary, per the spec's privacy stance: a session is the learner's own, and a shareable summary is a pressure machine.
  - 5. The summary never appears in a notification or digest; NTF-001's gate carries no summary payload.
  - 6. A test renders summaries over fixture days and asserts no comparison or judgment string appears.
  - 7. A test asserts no share or export affordance exists on the screen.
- **Data:** no new data.
- **API and events:** part of SUM-001's close. No new events.
- **UI:** the summary screen's restraint.
- **Repo placement:** core `packages/core/src/review/summary.ts` (`new`), tests (`new`).
- **Dependencies:** SUM-001, STA-002, NTF-001.
- **Acceptance:**
  - [ ] No comparisons of any kind.
  - [ ] Factual words only.
  - [ ] No streak figure.
  - [ ] No share, export or notification carries it.
- **Test plan:** a string-audit test over fixtures; an affordance test.
- **Sources:** our design.
- **Baseline:** `[ ]` no summary exists to restrain.
- **Arabic and RTL:** The factual register holds in both languages; the string audit runs on both.

### SUM-003 The way out is one tap: back to the deck, to the day, or done

- **Parent / sub-features:** SUM-001. Children SUM-003.1 (the exits), SUM-003.2 (the continue case).
- **What it does:** The summary offers three exits, deck, today and done, and, when cards remain that the session limit cut, one honest option to keep going.
- **Rules and edge cases:**
  - 1. The exits are: the deck screen, the day's stats (STA-001), and done, which returns to the study home; there is no fourth door.
  - 2. When the session ended at its limit with cards still due, one extra action offers to continue with a fresh session of the same mode, and it says how many remain, because hidden leftovers are how backlogs grow teeth.
  - 3. The continue action is absent when the queue is empty, and the summary never invents cards to keep the learner in the chair.
  - 4. Leaving by any exit writes nothing; the session was already the record.
  - 5. A test ends at the limit with five remaining and asserts the continue action and its count.
  - 6. A test ends with an empty queue and asserts three exits and no continue.
  - 7. A test takes each exit and asserts nothing is written.
- **Data:** no new data.
- **API and events:** part of SUM-001's close. No new events.
- **UI:** the exit row.
- **Repo placement:** core `packages/core/src/review/summary.ts` (`new`), tests (`new`).
- **Dependencies:** SUM-001, SES-001, STA-001.
- **Acceptance:**
  - [ ] Three exits, no fourth.
  - [ ] Continue appears only with real leftovers, counted.
  - [ ] No invented cards.
  - [ ] Exits write nothing.
- **Test plan:** a leftover test; an empty test; a no-write test.
- **Sources:** our design.
- **Baseline:** `[ ]` no summary flow exists.
- **Arabic and RTL:** The exit labels are translated.

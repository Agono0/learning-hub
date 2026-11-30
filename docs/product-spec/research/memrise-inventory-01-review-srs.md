# Learning Hub research: Memrise chunk 1 — Review modes, fixed-interval SRS, crowd-based item difficulty

Area: Memrise official help centers (memrise.zendesk.com, memriseandroid.zendesk.com). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary sources: official Memrise Zendesk help centers. No version pin available; retrieved 2026-11-29. Articles carry "Updated" stamps from March 2022 to September 2024. [V][D]
- Datedness caveat: the Memrise help center is split across multiple Zendesk subdomains (community courses, Android, beta); the articles used here are 2022-2024 vintage and may lag current app behavior. Treated as documentation of the documented mechanics, not confirmation of the current build. [V][I]
- No source was inaccessible.
- Measured fetch time (wall clock, `date`, EET = UTC+2, 2026-11-29): Memrise batch (5 pages): 01:07:38.554–01:07:39.682 (1.13 s). [V]

## 2. What Memrise documents

### 2.1 Fixed-interval spaced repetition

- The review schedule is a fixed, publicly documented ladder: next review in 4 hours > 12 hours > 24 hours > 6 days > 12 days > 48 days > 96 days > 6 months. A correct review moves the item one rung up; a wrong review resets it to the first rung (4 hours). Per-word due dates are viewable per level on the website. [V — SRS article]
- Classic Review presents due items at their "optimal time" in four test types: multiple-choice, tapping tests, typing tests, listening tests. The strength metaphor is a flower that fades and re-blooms on successful review. [V — Classic Review article]

### 2.2 Crowd-sourced item difficulty

- Items normally require 6 correct tests before being marked "learned" and moving to Review. On official Memrise courses, a pre-classification uses the average accuracy of all previous learners: Easy items need 3 tests, Moderate 4, Normal 6. A personal mistake on an "easy" item during its first tests removes the easy treatment for that learner (back to 6). The system cannot be disabled or customized, and each learner's accuracy feeds the difficulty model for later learners. [V — "3 or 4 times" article]

### 2.3 Difficult Words mode

- Items answered wrong one or more times are auto-marked difficult and drilled in a dedicated session; learners can also manually mark/unmark any word with a lightning-bolt toggle mid-session or in My Words. Typing tests in this mode may be guided with spelling help. [V — Difficult Words article]

### 2.4 Speed Review (arcade mode)

- Unlocked after learning at least 3 words; tests all learned-and-due items against a timer. Three hearts: a wrong answer or a timeout costs one; 15 consecutive correct answers earn one back. Score per item scales with answer speed. [V — Speed Review article]

## 3. Proposed Learning Hub design (proposal, not Memrise documentation)

Per-capability data-model hints. All of section 3 is proposal.

- A fully public fixed interval ladder with reset-to-first-rung on failure is the simplest schedulable SRS contract a learner can memorize; contrast with opaque adaptive models (Anki FSRS, Readwise half-lives). [I — informed by 2.1]
- Cold-start item difficulty from crowd accuracy (3/4/6 exposures), demoted to the slow path on the learner's own first mistake: population priors, individual overrides. [I — informed by 2.2]
- An error-derived "difficult" set as a first-class drill mode, with a manual override flag. [I — informed by 2.3]
- An arcade review variant (timer, lives, streak-based life recovery, speed-weighted scoring) as a motivational skin over the same due set. [I — informed by 2.4]

## 4. Acceptance checks (proposed tests only)

- [ ] A correct answer advances an item one rung (4h → 12h → ... → 6 months); a wrong answer returns it to 4 hours. (Tests 2.1)
- [ ] An item classified Easy is marked learned after 3 correct tests, but only if the learner made no early mistakes on it. (Tests 2.2)
- [ ] A word answered wrong appears in Difficult Words without manual flagging; unmarking it removes it. (Tests 2.3)
- [ ] In Speed Review, a wrong answer and a timeout each cost one heart, and a 15-correct streak restores one. (Tests 2.4)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Spaced repetition ladders: Anki chunk 2 (SM-2/FSRS), Mochi chunk 1, Brainscape chunk 1, Quizlet chunk 1, Readwise chunk 1 own scheduler families. Distinct Memrise semantics: a fixed public 8-rung ladder with full reset on error, and crowd-prior exposure counts.
- Hearts/lives: Duolingo chunk 1 owns hearts as a session currency; Speed Review's hearts with streak-based recovery are a distinct arcade ruleset.
- Error-driven practice: Brainscape's low-confidence resurfacing and Duolingo's mistake review are adjacent; Difficult Words adds a persistent manually-editable flag.
- Mixed test types per item: Quizlet chunk 1 owns mode variety; Memrise's four test types in Classic Review duplicate the concept.

Distinct content in this chunk: the fixed public interval ladder, crowd-sourced 3/4/6-test difficulty brackets with individual-mistake override, Difficult Words auto+manual flagging, Speed Review arcade rules.

## 6. Source ledger (exact URLs)

Official Memrise help centers (no version pin available; retrieved 2026-11-29; per-article Updated stamps 2022-03-11 to 2024-09-19):

1. https://memrise.zendesk.com/hc/en-us/articles/360015889057-How-does-the-spaced-repetition-system-work
2. https://memrise.zendesk.com/hc/en-us/articles/360015887697-What-is-Classic-Review-How-can-I-review-words-and-phrases-in-the-app
3. https://memriseandroid.zendesk.com/hc/en-us/articles/16002544682001-What-is-Difficult-Words-mode
4. https://memriseandroid.zendesk.com/hc/en-us/articles/16002571487377-What-is-Speed-Review
5. https://memrise.zendesk.com/hc/en-us/articles/360015974638-Why-am-I-only-tested-3-or-4-times-instead-of-6-on-some-items

# Learning Hub research: Quizlet chunk 1 — Study modes and spaced repetition

Area: Quizlet (docs-only, public help center). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Quizlet Help Center (help.quizlet.com, Zendesk). Hosted help pages carry no version pin; retrieved 2026-11-29 (freshness metadata, not a pin). [V][D]
- Help articles repeat their content per platform tab (iOS/Web/Android); repeated text was collapsed, platform differences kept. [V]
- No source was inaccessible.
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch R1, 5 pages (Studying on Quizlet, Learn, Practice Tests, Flashcards, Write mode): 01:00:08.174–01:00:08.690 (0.52 s). [V]
  - Batch R3, 4 pages (Spaced Repetition, Progress, Class Progress, Creating a class): 01:00:21.984–01:00:22.384 (0.40 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Quizlet documents

### 2.1 Study mode inventory

- Eight documented ways to study: flashcard sets, diagram sets, study activities (Flashcards, Learn, Write, Spell, Test), activities/games (Blast, Blocks, Match, Classic Quizlet Live), Practice Tests, Study Guides, Expert Solutions. Write and Spell are no longer standalone modes; both live inside Learn's Options menu. Gravity is retired (Match is the suggested replacement). [V — Studying on Quizlet]
- Diagram sets (label an image/map with terms) are a paid-tier creation feature. [V — Studying on Quizlet]

### 2.2 Flashcards mode

- Flip by clicking; keyboard arrows or buttons move through the set; a round requires reviewing every card. Options: Play (auto-cycle), Shuffle, and Flashcard sorting into "Still learning" and "Know" groups; default card side is definition-first, switchable. Text-to-speech audio per card where the language supports it. [V — Studying with Flashcards]
- Flashcard progress does not sync across devices (quitting saves progress locally only). [V — Studying with Flashcards]

### 2.3 Learn mode

- Personalized study path "built on learning science principles and powered by machine learning"; questions get progressively harder; subscriber features named: custom study paths, Progress tracking, smart grading ("focus on concepts instead of rote memorization"). [V — Studying with Learn, Studying on Quizlet]
- Options: answer with terms/definitions/specific language; starred terms only; shuffle; audio settings; question-type selection; grading option; Write and Spell modes inside Options; "Retype correct answers" for missed written questions. [V — Studying with Learn]
- Free tier: a limited number of Learn rounds per set. Class members get free Learn/Test access for their class's sets (teacher-created classes). [V — Studying on Quizlet, Studying with Learn]

### 2.4 Test mode

- Generates a scored mock exam from a set with configurable question count and question types; no progress saving mid-test; starring terms first scopes the test to starred terms. Free tier: one practice test per set. [V — Studying with Test]

### 2.5 Practice Tests (AI)

- AI-powered generation from uploaded notes or flashcard sets, distinct from Test; configurable question amount, type, and time limit; simulates a full-length exam; limited to sciences and humanities content. Notes pasted as text need at least 300 characters; written responses capped at 200 characters. Saved tests live in Your library > Practice tests; shareable; set-selection and folder features web-only at authoring time. [V — Studying with Practice Tests]
- Gating: subscribers only, English interface, with per-country minimum ages (14 US; 16 AU/CA/IE/NZ/UK; 18 in a listed set of other countries); younger users get multiple choice only, with parent-confirmed accounts for written questions. [V — Studying with Practice Tests]

### 2.6 Spaced Repetition (dedicated mode)

- A study method inside Flashcards alongside "Browse cards" and "Basic sorting"; website-only at authoring time; may auto-select for larger sets. [V — Studying with Spaced Repetition; D]
- Documented rating ladder and interval semantics: Repeat (didn't remember; returns within minutes), Hard (remembered with difficulty; returns soon), Okay (remembered; typically about a day), Easy (remembered easily; typically four or more days). Review ends when no cards are due. [V]
- Controls: "New cards per day" cap; unreviewed cards marked New; after daily review, normal browsing continues. Keyboard: space flips, 1-4 rate. Optional daily reminder at 10 a.m. local time. [V]
- The scheduling algorithm itself is not documented beyond these qualitative intervals. [U]

### 2.7 Progress

- Paid-tier feature tracking answers across activities (game modes excluded); groups a set's terms by correctness frequency (Not Studied / Still Learning / Mastered); syncs across web and mobile; starring a mastery group scopes a study session to it. [V — Using Progress for targeted studying]
- For teachers (Plus for teachers): Class Progress shows per-student mode completion (gray/dark/check states) and a Mastery view of most-missed terms; default two-week window; requires class membership and logged-in studying. [V — Using Class Progress]

## 3. Proposed Learning Hub design (proposal, not Quizlet documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Study modes as independent engines over one set entity: passive flip-through, adaptive path (Learn), one-shot scored exam (Test), AI-generated exam, and scheduled review (spaced repetition) share the set but keep separate per-mode state. [I — informed by 2.1-2.6]
- Four-grade recall ladder with coarse documented intervals (minutes / soon / ~1 day / ~4+ days) is enough for a legible MVP scheduler; a "new cards per day" cap and a fixed-time daily reminder complete the loop. [I — informed by 2.6]
- Mode-specific statelessness where it fits: Test as a disposable session (no resume), Flashcards as lightweight local state — contrast with Progress, which syncs. Choose per mode deliberately. [I — informed by 2.2, 2.4, 2.7]
- Mastery bucketing (not studied / learning / mastered) derived from cross-activity answer history, with star-to-study scoping as the bridge from tracking to action. [I — informed by 2.7]
- Fold narrow modes (Write, Spell) into the main adaptive mode as answer-format options rather than separate surfaces. [I — informed by 2.3]

## 4. Acceptance checks (proposed tests only)

- [ ] A Flashcards round requires every card once; shuffle randomizes without skipping. (Tests 2.2)
- [ ] Rating a card Repeat resurfaces it in the same session; Easy removes it for multiple days. (Tests 2.6)
- [ ] Daily spaced-repetition review stops when no cards are due, then allows free browsing. (Tests 2.6)
- [ ] New-cards-per-day cap limits introductions but not due reviews. (Tests 2.6)
- [ ] Navigating away from a Test discards it; a completed Test shows a score and review. (Tests 2.4)
- [ ] Starring "Still learning" terms starts a session containing only those terms. (Tests 2.7)
- [ ] Write/Spell appear as answer formats inside the adaptive mode, not as separate modes. (Tests 2.3)

## 5. Overlap with already delivered chunks

- Anki chunks 1-3 (mine): Anki owns the deep scheduling reference. Quizlet's spaced repetition is documented only at the qualitative-interval level (2.6); no FSRS/SM-2 detail is duplicated or invented.
- Logseq chunk 4 (mine, flashcards): #card model lives there; Quizlet's per-mode engines are a different shape.
- Obsidian worker's RemNote area: flashcard study modes there; no content shared here.
- Wonderspace focus/audio chunks: timer and audio mechanics belong there; Quizlet's TTS noted only as a per-card feature.
- Quizlet chunk 2 (mine, following): sets, sharing, classes, pricing; Progress/Class Progress boundary noted, teacher detail there.

## 6. Source ledger (exact URLs)

Official Quizlet Help Center, retrieved 2026-11-29:

1. https://help.quizlet.com/hc/en-us/articles/360030841732-Studying-on-Quizlet
2. https://help.quizlet.com/hc/en-us/articles/360030986971-Studying-with-Learn
3. https://help.quizlet.com/hc/en-us/articles/360030642972-Studying-with-Test
4. https://help.quizlet.com/hc/en-us/articles/25946589648013-Studying-with-Practice-Tests
5. https://help.quizlet.com/hc/en-us/articles/360030988091-Studying-with-Flashcards
6. https://help.quizlet.com/hc/en-us/articles/360030990531-Studying-with-Write-mode
7. https://help.quizlet.com/hc/en-us/articles/48324742264077-Studying-with-Spaced-Repetition
8. https://help.quizlet.com/hc/en-us/articles/360048803491-Using-Progress-for-targeted-studying
9. https://help.quizlet.com/hc/en-us/articles/360030512432-Using-Class-Progress

> QUARANTINED (access-compliance hold, 2026-11-29): Khan help terms reportedly restrict scraping and bots. Excluded from credit and reuse. Provenance kept, no factual falsity implied, no further retrieval.

# Learning Hub research: Khan Academy chunk 1 — Mastery and progress model

Area: Khan Academy (docs-only, official help center). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Khan Academy Help Center (support.khanacademy.org). No version pin available; retrieved 2026-11-29. Article "Updated" dates recorded inline. [V][D]
- No source was inaccessible.
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch K1, 5 pages (course/unit mastery, mastery levels, percentage, percentage update, progress): 01:05:00.055–01:05:00.219 (0.16 s). [V]
  - Batch K2, 1 page (course levels): 01:05:04.996–01:05:05.360 (0.36 s). [V]
  - Batch K3, 1 page (energy points/badges/avatars): 01:05:08.129–01:05:08.294 (0.17 s). [V]

## 2. What Khan Academy documents

### 2.1 Skill levels and exact transition rules (updated 2023-08-21)

Five levels per skill: Not started, Attempted, Familiar, Proficient, Mastered. Documented transitions:

- Exercise scoring: <70% correct -> Attempted; 70-99% -> Familiar; 100% -> Proficient. [V]
- Mixed-skill assessments (quizzes, unit tests, course challenges): a correct answer on the skill levels Not started/Attempted -> Familiar, Familiar -> Proficient, Proficient -> Mastered; a miss moves Proficient -> Familiar and Mastered -> Proficient (and Not started/Familiar -> Attempted on a miss). Mastered is reachable only through mixed-skill assessments, not single-skill exercises. [V]
- Levels move both up and down with performance; activity summaries show which skills leveled up, down, or held, sometimes with recommended lessons. [V — course/unit mastery, updated 2026-08-25]

### 2.2 Mastery percentage

- Course/unit mastery percentage = skills at Proficient or Mastered / total skills; Not started, Attempted, and Familiar never count. Example documented: 5 of 20 = 25%. An August 2026 update unified the calculation across Classic Khan Academy and Khan Academy Reimagined; the course/unit mastery article notes the new calculation excludes Brazil and Peru. [V — percentage articles, updated 2026-08-25/26; D]
- Reimagined UI may phrase it as "X of Y skills to Proficient" (Mastered also counts). [V]

### 2.3 Prerequisite propagation ("Mastery Movement")

- Mixed-skill assessments include skills that build on prerequisites; completing a harder skill also moves the mastery level of its prerequisite skills, so the number of skills leveled up or down can exceed the number of questions answered. [V — progress article, updated 2024-09-18]

### 2.4 Course Levels (updated 2024-07-30)

- A course level counts "skills to proficient": each newly Proficient skill earns 1 skill point; leveling down a previously proficient skill loses the point. A "covered skill" attached to a skill grants an extra point when the main skill reaches proficient. [V]
- Progression is triangular: at level N you need N skill points to reach level N+1 (level 1 -> 2 takes 1 point; level 10 -> 11 takes 10). Course level count depends on skill count (examples: 6 levels/17 skills, 13 levels/88 skills). [V]
- All skills proficient marks the course complete. Content-team updates add or remove skills; completions can be reopened by added skills, and removed skills can move a level up, down, or not at all. [V]

### 2.5 Effort and identity layer (updated 2025-06-23)

- Energy points measure effort, explicitly not mastery or ability; earned for programming challenges, videos (new and re-watched), practice problems, and tasks. [V]
- Badges reward behaviors (point earning, mastery achievements, community, computer science) across five rarity tiers: Meteorite, Moon, Earth, Sun, Black Hole, plus Challenge Patches for units/tutorials/special activities. Avatars unlock and evolve with energy points. [V]

### 2.6 Progress surfaces

- Individual student report: exercise minutes, total learning minutes, and an activity log sortable by timeframe, material, and activity type, with a "change" column showing which skills moved per activity. [V — progress article]

## 3. Proposed Learning Hub design (proposal, not Khan Academy documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Skill graph as the unit of progress: courses decompose into skills, each carrying a small state machine with documented score thresholds (70%/100%) for single-skill work and promotion/demotion edges for mixed assessments. [I — informed by 2.1]
- Reserve the top level for mixed-context performance: Mastered requires demonstrating the skill among other skills, not in isolation — a cheap transfer check. [I — informed by 2.1]
- Aggregate mastery as a plain ratio of skills past a threshold, not a weighted model: legible to learners and stable across UI redesigns. [I — informed by 2.2]
- Prerequisite edges that propagate results: answering a downstream skill updates upstream skills, so assessments cover more of the graph than their question count. [I — informed by 2.3]
- Separate effort from mastery: an effort currency (energy points) and behavior badges keep motivation loops from contaminating the mastery signal. [I — informed by 2.5]
- Content versioning with progress reconciliation: adding/removing skills recomputes totals and can reopen a "complete" course. [I — informed by 2.4]

## 4. Acceptance checks (proposed tests only)

- [ ] 100% on an exercise sets the skill to Proficient; 85% sets Familiar; 50% sets Attempted. (Tests 2.1)
- [ ] Mastered is unreachable via single-skill exercises; a correct mixed-assessment answer moves Proficient -> Mastered, a miss moves Mastered -> Proficient. (Tests 2.1)
- [ ] Mastery percentage counts only Proficient+ skills; a Familiar skill does not move it. (Tests 2.2)
- [ ] Passing a unit test on a downstream skill also levels its prerequisite skills. (Tests 2.3)
- [ ] Losing Proficient on a skill subtracts its skill point and can drop the course level. (Tests 2.4)
- [ ] Adding skills to a completed course reopens completion. (Tests 2.4)
- [ ] Re-watching a video earns effort points without changing any skill level. (Tests 2.5)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Mastery buckets (not studied/learning/mastered): Quizlet chunk 1 documents the same bucketing pattern. Distinct here: exact percentage thresholds, bidirectional level movement, assessment-only top level, prerequisite propagation.
- Mastery as an average: Brainscape chunk 1 (weighted average of confidence) is the same aggregation instinct; distinct here: threshold-count ratio over a skill graph instead of mean confidence.
- Effort vs mastery separation: Duolingo chunk 1 separates XP (effort) from course progress; energy points duplicate that pattern; only the five-tier badge ladder and avatar evolutions are distinct.
- Progress activity log: Quizlet Class Progress and Brainscape Learners Tab cover the teacher view pattern; Khan's per-activity "change" column is the distinct detail.

Distinct content in this chunk: exact 70%/100% exercise thresholds, mixed-assessment-only Mastered, prerequisite mastery movement, triangular course levels with skill points and covered skills, content-update reconciliation, energy-points-as-effort.

## 6. Source ledger (exact URLs)

Official Khan Academy Help Center (no version pin available; retrieved 2026-11-29; article updated dates inline):

1. https://support.khanacademy.org/hc/en-us/articles/115002552631-What-are-Course-and-Unit-Mastery (updated 2026-08-25)
2. https://support.khanacademy.org/hc/en-us/articles/5548760867853--How-do-Khan-Academy-s-Mastery-levels-work (updated 2023-08-21)
3. https://support.khanacademy.org/hc/en-us/articles/48411237993357-How-is-my-mastery-percentage-calculated (updated 2026-08-25)
4. https://support.khanacademy.org/hc/en-us/articles/48431088309645-Update-How-mastery-percentage-is-calculated-on-Khan-Academy (updated 2026-08-26)
5. https://support.khanacademy.org/hc/en-us/articles/360032987591-How-can-I-understand-my-progress-in-Khan-Academy (updated 2024-09-18)
6. https://support.khanacademy.org/hc/en-us/articles/28801454895373-How-do-Course-Levels-work (updated 2024-07-30)
7. https://support.khanacademy.org/hc/en-us/articles/202487710-What-are-energy-points-badges-and-avatars (updated 2025-06-23)

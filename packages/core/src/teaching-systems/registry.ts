/**
 * The teaching systems a course may name, and the approaches that were rejected.
 *
 * Only systems whose every field the pipeline honours appear in `TEACHING_SYSTEMS`. A named
 * approach that cannot change a session is not listed as an option — that is the failure this layer
 * exists to end, and listing it would reproduce it one level up. Each entry names the mechanism it
 * changes and the evidence behind it; `REJECTED_APPROACHES` records the rest with the reason, so
 * nobody re-adds them as labels later.
 *
 * `default` (no system chosen) is the app's own queue: FSRS-6 intervals (Cepeda et al. 2006/2008;
 * the scheduler in `../fsrs.ts`), most-overdue first, round-robined across decks — that is to say
 * already interleaved practice, which is why interleaving is not a system a course picks.
 *
 * The evidence below is the reviewed set from the learning-science report of 5 Dec 2026; the
 * citations are the ones that report checked against the primary sources, and the caveats are its
 * caveats, not decoration.
 */
import { DEFAULT_TEACHING_CONFIG, type TeachingConfig } from './types'

export interface TeachingSystem {
  id: string
  /** What the course picks in a list. */
  label: string
  /** One line a course owner reads before choosing it. */
  blurb: string
  /** The research this system rests on, as citations a reader can check. */
  evidence: string
  /** The honest caveat, in the same line a course owner reads. */
  caveat: string | null
  /** What it changes in the machinery, in one line. */
  changes: string
  /** The field values the system sets. Course overrides sit above these. */
  config: TeachingConfig
}

const BASE: TeachingConfig = {
  order: 'auto',
  sessionLimit: DEFAULT_TEACHING_CONFIG.sessionLimit,
  recognitionAllowed: true,
  newItemPolicy: 'fixed',
  newItemsPerSession: null,
  targetAccuracy: 0.85,
}

/**
 * Blocked practice: the queue's own interleaving is undone so cards run in deck (or lesson) blocks.
 *
 * The evidence is material-dependent, which is why the app default is `auto` and this system is a
 * deliberate override: interleaving is ahead overall (g = 0.42, 59 studies) and for mathematics
 * (g = 0.34), but blocking wins for word materials (g = -0.39) — Brunmair & Richter (2019);
 * Rohrer & Taylor (2007); Rohrer et al. (2020), a preregistered cluster RCT at d = 0.83.
 */
const BLOCKED: TeachingSystem = {
  id: 'blocked',
  label: 'Blocked practice',
  blurb: 'One topic at a time: cards stay grouped by deck and lesson instead of mixing.',
  evidence:
    'Brunmair & Richter (2019), Psychological Bulletin 145:1029 — g = 0.42 overall, g = 0.34 for maths, g = -0.39 for word materials; Rohrer & Taylor (2007); Rohrer et al. (2020) d = 0.83',
  caveat: 'Blocking is the better choice for vocabulary and word lists, and unclear for prose.',
  changes: 'session order — groups cards back into deck (or lesson) blocks instead of interleaving',
  config: { ...BASE, order: 'blocked' },
}

/**
 * Recall formats only: multiple-choice cards are never served, so every response is produced from
 * a cue rather than recognised. Rowland (2014) found initial recall tests beat recognition tests;
 * Adesope et al. (2017) put practice-test comparisons at g = 0.61 and Yang et al. (2021) at
 * g = 0.499 across 222 classroom studies.
 */
const RECALL_FORMATS: TeachingSystem = {
  id: 'recall-formats',
  label: 'Recall formats only (no multiple choice)',
  blurb:
    'Multiple-choice cards are left out of the session, so every answer is produced, not recognised.',
  evidence:
    'Rowland (2014), Psychological Bulletin 140:1432 — recall formats beat recognition; Adesope et al. (2017) g = 0.61; Yang et al. (2021) g = 0.499 over 222 classroom studies',
  caveat: null,
  changes: 'item selection — multiple-choice cards are excluded from the session entirely',
  config: { ...BASE, recognitionAllowed: false },
}

/**
 * Adaptive new-item dose: how many never-seen cards enter a session moves with the learner's recent
 * accuracy instead of being a fixed number.
 *
 * This is the one honest basis for the new-card inflow knob, and it is a heuristic: Wilson et al.
 * (2019) derive ~85.87% as the fastest-learning point for gradient-descent learners in simulation,
 * not a classroom result. `adjustDifficulty()` in `review.ts` already targets 65–90% accuracy but
 * nothing uses it to size a session; this system is that use.
 */
const ADAPTIVE_DOSE: TeachingSystem = {
  id: 'adaptive-new-dose',
  label: 'Adaptive new-card dose',
  blurb:
    'The number of new cards per session follows how you have been doing, aiming near 85% correct.',
  evidence:
    'Wilson, Shenhav, Straccia & Cohen (2019), Nature Communications 10:4646 — ~85.87% accuracy is the fastest-learning point for gradient-descent learners (simulation, not a classroom trial)',
  caveat:
    'A heuristic. It is not proven in classrooms, and the app must say so wherever it shows it.',
  changes: 'session composition — the never-seen card dose is derived from recent accuracy',
  config: { ...BASE, newItemPolicy: 'target-accuracy' },
}

/** Every system a course can name, in the order a selector lists them. */
export const TEACHING_SYSTEMS: readonly TeachingSystem[] = [BLOCKED, RECALL_FORMATS, ADAPTIVE_DOSE]

/** One system by id, or undefined for an unknown id (never guessed, never defaulted silently). */
export function teachingSystemById(id: string | null | undefined): TeachingSystem | undefined {
  if (!id) return undefined
  return TEACHING_SYSTEMS.find((system) => system.id === id)
}

export interface RejectedApproach {
  id: string
  label: string
  /** Why it is not a course option, in one plain sentence. */
  reason: string
}

/**
 * Approaches the evidence report looked at and refused as course options. They stay here so a
 * future row does not re-add them as a label: each one is either the engine itself, already a
 * per-deck setting, a duplicate of another row, or a principle with no operational content.
 */
export const REJECTED_APPROACHES: readonly RejectedApproach[] = [
  {
    id: 'spaced-repetition',
    label: 'Spaced repetition',
    reason:
      'It is the engine (FSRS-6 plus per-deck retention and interval ceiling). A course that "chooses" it behaves exactly like every other course.',
  },
  {
    id: 'expanding-intervals',
    label: 'Expanding intervals',
    reason:
      'A settled negative result: expanding, equal and contracting relative schedules did not differ (Karpicke & Bauernschmidt 2011), and a toggle would only make FSRS worse.',
  },
  {
    id: 'retrieval-practice',
    label: 'Retrieval practice',
    reason:
      'Every review in this app is already a retrieval attempt. The one real lever is retrieval effort, which ships as the recall-formats system.',
  },
  {
    id: 'dual-coding',
    label: 'Dual coding',
    reason:
      'A theory of representation with no intervention effect size of its own; the app already supports images, occlusion and sketch cards. No session-level difference to sell.',
  },
  {
    id: 'desirable-difficulty',
    label: 'Desirable difficulty',
    reason:
      'A principle, not a technique: it has no operational content of its own, and its predictions are not uniform (interleaving helps maths and hurts word lists).',
  },
  {
    id: 'generation-effect',
    label: 'Generation effect',
    reason:
      'Duplicate of the testing effect and of the existing generation ladder; producing an answer from a cue is what retrieval practice already measures.',
  },
  {
    id: 'pretesting',
    label: 'Pretesting / errorful generation',
    reason:
      'Contested: post-testing (d = 0.74) beat pre-testing (d = 0.35) and was the only one that transferred (Latimier et al. 2021). It stays available as the queue\u2019s own pretest mode, not as a claim.',
  },
  {
    id: 'feedback-timing',
    label: 'Delayed feedback',
    reason:
      'Already a per-deck switch (`decks.delayed_feedback`) that the review route honours; making it a course system would duplicate it.',
  },
]

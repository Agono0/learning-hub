/**
 * Breathing and grounding breaks (spec 08 file 21, AMB-2100..2105).
 *
 * A short guided exercise that can run between sessions or inside a
 * session break. It is not a session: nothing here writes focus time,
 * streaks, scores, badges or reminders (AMB-2105), and nothing is
 * inferred about the user - every exercise is started by the user
 * (AMB-2100 rule 7).
 *
 * The module is pure and clock-injected like the session machine; the
 * web layer renders the pacer, plays the optional cues (AMB-2102) and
 * emits the breathing.started / breathing.stopped events.
 */

/** Fixed exercise lengths in minutes; there is no open-ended mode (rule 1). */
export const BREATHING_LENGTHS_MIN = [1, 2, 3, 5] as const

/** Phase comfort limits (AMB-2101 rule 3): never faster than 2 s, never held past 8 s. */
export const BREATH_PHASE_MIN_SECONDS = 2
export const BREATH_PHASE_MAX_SECONDS = 8

export type BreathPhaseKind = 'in' | 'hold' | 'out'

export interface BreathPhase {
  kind: BreathPhaseKind
  seconds: number
}

export interface BreathingPattern {
  /** 'even' | 'long-exhale' | 'box' for shipped patterns, 'custom' for the user's own. */
  id: string
  /** i18n key for the label; patterns never ship hardcoded copy. */
  nameKey: string
  phases: readonly BreathPhase[]
  /** Patterns with a long hold say so (AMB-2101 rule 4). */
  longHold: boolean
}

/** The three shipped patterns; nothing else ships (AMB-2101 rule 1). Default: even. */
export const BREATHING_PATTERNS: readonly BreathingPattern[] = [
  {
    id: 'even',
    nameKey: 'breathing.pattern.even',
    phases: [
      { kind: 'in', seconds: 4 },
      { kind: 'out', seconds: 4 },
    ],
    longHold: false,
  },
  {
    id: 'long-exhale',
    nameKey: 'breathing.pattern.longExhale',
    phases: [
      { kind: 'in', seconds: 4 },
      { kind: 'out', seconds: 6 },
    ],
    longHold: false,
  },
  {
    id: 'box',
    nameKey: 'breathing.pattern.box',
    phases: [
      { kind: 'in', seconds: 4 },
      { kind: 'hold', seconds: 4 },
      { kind: 'out', seconds: 4 },
      { kind: 'hold', seconds: 4 },
    ],
    longHold: false,
  },
] as const

export const DEFAULT_BREATHING_PATTERN_ID = 'even'

/** Input for a custom pattern (AMB-2101 rule 2). Holds are optional. */
export interface CustomPatternInput {
  inSeconds: number
  outSeconds: number
  holdAfterInSeconds?: number
  holdAfterOutSeconds?: number
}

/**
 * Validates a custom pattern; returns refusal reasons (empty = valid).
 * Limits: every phase 2..8 s, exhale never shorter than the inhale,
 * no hold longer than 8 s (rules 2-3).
 */
export function validateCustomPattern(input: CustomPatternInput): string[] {
  const errors: string[] = []
  const phases: [string, number | undefined][] = [
    ['inSeconds', input.inSeconds],
    ['outSeconds', input.outSeconds],
    ['holdAfterInSeconds', input.holdAfterInSeconds],
    ['holdAfterOutSeconds', input.holdAfterOutSeconds],
  ]
  for (const [name, value] of phases) {
    if (value === undefined) continue
    if (
      !Number.isInteger(value) ||
      value < BREATH_PHASE_MIN_SECONDS ||
      value > BREATH_PHASE_MAX_SECONDS
    ) {
      errors.push(
        `${name} must be an integer ${BREATH_PHASE_MIN_SECONDS}..${BREATH_PHASE_MAX_SECONDS}`,
      )
    }
  }
  if (input.outSeconds < input.inSeconds) {
    errors.push('the exhale must never be shorter than the inhale')
  }
  return errors
}

/** Builds the user's custom pattern, or null when invalid. */
export function buildCustomPattern(input: CustomPatternInput): BreathingPattern | null {
  if (validateCustomPattern(input).length > 0) return null
  const phases: BreathPhase[] = [{ kind: 'in', seconds: input.inSeconds }]
  if (input.holdAfterInSeconds !== undefined) {
    phases.push({ kind: 'hold', seconds: input.holdAfterInSeconds })
  }
  phases.push({ kind: 'out', seconds: input.outSeconds })
  if (input.holdAfterOutSeconds !== undefined) {
    phases.push({ kind: 'hold', seconds: input.holdAfterOutSeconds })
  }
  return {
    id: 'custom',
    nameKey: 'breathing.pattern.custom',
    phases,
    longHold: phases.some((p) => p.kind === 'hold' && p.seconds > 4),
  }
}

/** What the pacer shows; every cue has this visual counterpart (AMB-2102 rule 7). */
export interface BreathingSnapshot {
  /** True once the full length elapsed. */
  done: boolean
  /** True after stop(); a stopped exercise ends immediately, no confirmation (rule 5). */
  stopped: boolean
  phase: BreathPhaseKind
  /** Seconds into the current phase (drives the pacer's scale). */
  phaseElapsedSeconds: number
  phaseSeconds: number
  secondsLeft: number
  /** Which cycle we are in (0-based); pattern changes apply at the next boundary. */
  cycleIndex: number
}

/**
 * One running exercise. Time-driven via tick(), clock-injected.
 * Records nothing: no stats, no streaks, no completion count (AMB-2105).
 */
export class BreathingExercise {
  private pattern: BreathingPattern
  private queuedPattern: BreathingPattern | null = null
  private phaseIndex = 0
  private phaseStartedAt: number
  private readonly startedAt: number
  private readonly endsAt: number
  private stoppedValue = false
  private cycle = 0

  constructor(
    pattern: BreathingPattern,
    lengthMinutes: number,
    private readonly now: () => number,
  ) {
    if (!(BREATHING_LENGTHS_MIN as readonly number[]).includes(lengthMinutes)) {
      throw new Error(`length must be one of ${BREATHING_LENGTHS_MIN.join(', ')} minutes`)
    }
    this.pattern = pattern
    this.startedAt = now()
    this.phaseStartedAt = this.startedAt
    this.endsAt = this.startedAt + lengthMinutes * 60_000
  }

  /** Total exercise length in seconds. */
  get lengthSeconds(): number {
    return (this.endsAt - this.startedAt) / 1000
  }

  /** Queues a pattern change; it applies at the next cycle boundary (rule 7). */
  setPatternNextCycle(pattern: BreathingPattern): void {
    this.queuedPattern = pattern
  }

  /** Stops immediately; one action, no confirmation (rule 5). */
  stop(): void {
    this.stoppedValue = true
  }

  /** Advances phases and returns the current snapshot for the pacer. */
  tick(): BreathingSnapshot {
    const now = this.now()
    if (this.stoppedValue || now >= this.endsAt) {
      const current = this.pattern.phases[this.phaseIndex]
      return {
        done: now >= this.endsAt,
        stopped: this.stoppedValue,
        phase: current.kind,
        phaseElapsedSeconds: 0,
        phaseSeconds: current.seconds,
        secondsLeft: Math.max(0, Math.ceil((this.endsAt - now) / 1000)),
        cycleIndex: this.cycle,
      }
    }
    // Advance through any phases that elapsed since the last tick.
    let guard = 0
    while (guard++ < 100) {
      const current = this.pattern.phases[this.phaseIndex]
      const phaseEndsAt = this.phaseStartedAt + current.seconds * 1000
      if (now < phaseEndsAt) break
      this.phaseStartedAt = phaseEndsAt
      this.phaseIndex += 1
      if (this.phaseIndex >= this.pattern.phases.length) {
        // Cycle boundary: a queued pattern takes effect here (rule 7).
        this.phaseIndex = 0
        this.cycle += 1
        if (this.queuedPattern) {
          this.pattern = this.queuedPattern
          this.queuedPattern = null
        }
      }
    }
    const current = this.pattern.phases[this.phaseIndex]
    return {
      done: false,
      stopped: false,
      phase: current.kind,
      phaseElapsedSeconds: (now - this.phaseStartedAt) / 1000,
      phaseSeconds: current.seconds,
      secondsLeft: Math.max(0, Math.ceil((this.endsAt - now) / 1000)),
      cycleIndex: this.cycle,
    }
  }
}

/**
 * AMB-2103 rule 3: an exercise longer than the remaining break is
 * shortened to the remaining time, and the UI says so before starting.
 */
export function shortenToRemaining(
  lengthSeconds: number,
  remainingBreakSeconds: number,
): { seconds: number; shortened: boolean } {
  if (remainingBreakSeconds >= lengthSeconds) {
    return { seconds: lengthSeconds, shortened: false }
  }
  return { seconds: Math.max(0, Math.floor(remainingBreakSeconds)), shortened: true }
}

/**
 * Grounding prompts (AMB-2104): a fixed local 5-4-3-2-1 list, stepped
 * through at the user's own pace - no timer, no countdown. Keys only;
 * the translated copy lives in the i18n catalogs and is never fetched
 * (rule 3). Prompts stay external (things you see/hear around you) and
 * avoid distressing body references (rule 4).
 */
export const GROUNDING_PROMPT_KEYS = [
  'breathing.grounding.see5',
  'breathing.grounding.hear4',
  'breathing.grounding.touch3',
  'breathing.grounding.smell2',
  'breathing.grounding.taste1',
] as const

/** The prompt key at a step, or null past the end (the "done" state). */
export function groundingStepKey(stepIndex: number): string | null {
  return GROUNDING_PROMPT_KEYS[stepIndex] ?? null
}

/** Events the web layer emits (AMB-2100 API and events). No payload beyond length/pattern. */
export type BreathingEvent =
  | { type: 'breathing.started'; lengthMinutes: number; patternId: string }
  | { type: 'breathing.stopped'; elapsedSeconds: number; completed: boolean }

/**
 * Focus strategies (S3-32 / S3-80) — SP's Pomodoro / Flowtime / Countdown
 * modes as a pure state machine over the existing timer's wall-clock phase
 * model (`use-global-timer` owns the ticks; this module owns the RULES).
 *
 * - **pomodoro** — fixed focus blocks; every `longBreakEvery`-th focus run
 *   earns the long break.
 * - **flowtime** — no fixed focus end: the run ends when the user stops
 *   (`completeFocusRunEarly`), and the earned break = elapsed ×
 *   `breakRatio` (min `minBreakMinutes`).
 * - **countdown** — one fixed block; S3-80's default is the task's
 *   REMAINING estimate (`countdownMinutesFor`).
 *
 * The binding half (S3-34): the state carries `taskId` — the timer logs
 * ticks against that task with `source: 'focus'` while the mode runs; the
 * Max Focus path binds the same way (a Max session started from a task).
 *
 * Pure: `nowMs` injected; phases are wall-clock `phaseEndsAtMs` like the
 * focus-timer module (drift-free resume).
 */
export const FOCUS_STRATEGIES = ['pomodoro', 'flowtime', 'countdown'] as const

/** The {@link FOCUS_STRATEGIES} union. */
export type FocusStrategy = (typeof FOCUS_STRATEGIES)[number]

/** One validation problem: the field it belongs to, and what was wrong with it. */
export interface FocusModeIssue {
  path: (string | number)[]
  message: string
}

function describe(raw: unknown): string {
  if (raw === null) return 'null'
  if (Array.isArray(raw)) return 'array'
  return typeof raw
}

function integerInRange(
  raw: unknown,
  path: (string | number)[],
  min: number,
  max: number,
): { data: number } | { issues: FocusModeIssue[] } {
  if (typeof raw !== 'number' || !Number.isInteger(raw)) {
    return { issues: [{ path, message: `Expected an integer, received ${describe(raw)}` }] }
  }
  if (raw < min) {
    return { issues: [{ path, message: `Number must be greater than or equal to ${min}` }] }
  }
  if (raw > max) {
    return { issues: [{ path, message: `Number must be less than or equal to ${max}` }] }
  }
  return { data: raw }
}

function integerAtLeast(
  raw: unknown,
  path: (string | number)[],
  min: number,
): { data: number } | { issues: FocusModeIssue[] } {
  if (typeof raw !== 'number' || !Number.isInteger(raw)) {
    return { issues: [{ path, message: `Expected an integer, received ${describe(raw)}` }] }
  }
  if (raw < min) {
    return { issues: [{ path, message: `Number must be greater than or equal to ${min}` }] }
  }
  return { data: raw }
}

/** A config object's field: absent means the default, present means validated. */
function configField(
  raw: Record<string, unknown>,
  key: string,
  fallback: number,
  min: number,
  max: number,
  issues: FocusModeIssue[],
): number {
  const value = raw[key] === undefined ? fallback : raw[key]
  const parsed = integerInRange(value, [key], min, max)
  if ('issues' in parsed) {
    issues.push(...parsed.issues)
    return fallback
  }
  return parsed.data
}

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/** Pomodoro cadence (SP defaults: 25/5, long 15 every 4). */
export interface PomodoroConfig {
  focusMinutes: number
  breakMinutes: number
  longBreakMinutes: number
  longBreakEvery: number
}

export const POMODORO_DEFAULTS: PomodoroConfig = {
  focusMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
  longBreakEvery: 4,
}

export function validatePomodoroConfig(
  input: unknown,
): { data: PomodoroConfig } | { issues: FocusModeIssue[] } {
  if (!isPlainObject(input)) {
    return { issues: [{ path: [], message: `Expected an object, received ${describe(input)}` }] }
  }
  const issues: FocusModeIssue[] = []
  const data: PomodoroConfig = {
    focusMinutes: configField(input, 'focusMinutes', 25, 5, 120, issues),
    breakMinutes: configField(input, 'breakMinutes', 5, 1, 60, issues),
    longBreakMinutes: configField(input, 'longBreakMinutes', 15, 5, 60, issues),
    longBreakEvery: configField(input, 'longBreakEvery', 4, 2, 10, issues),
  }
  return issues.length > 0 ? { issues } : { data }
}

/** Flowtime earn rule: break = elapsed x ratio, floored at the minimum. */
export interface FlowtimeConfig {
  /** Break as a percentage of the elapsed focus run (SP: ~20%). */
  breakRatioPercent: number
  minBreakMinutes: number
}

export const FLOWTIME_DEFAULTS: FlowtimeConfig = {
  breakRatioPercent: 20,
  minBreakMinutes: 5,
}

export function validateFlowtimeConfig(
  input: unknown,
): { data: FlowtimeConfig } | { issues: FocusModeIssue[] } {
  if (!isPlainObject(input)) {
    return { issues: [{ path: [], message: `Expected an object, received ${describe(input)}` }] }
  }
  const issues: FocusModeIssue[] = []
  const data: FlowtimeConfig = {
    breakRatioPercent: configField(input, 'breakRatioPercent', 20, 10, 50, issues),
    minBreakMinutes: configField(input, 'minBreakMinutes', 5, 1, 30, issues),
  }
  return issues.length > 0 ? { issues } : { data }
}

/** Countdown: one fixed block (S3-80 defaults it to the task's remainder). */
export interface CountdownConfig {
  minutes: number
}

export const COUNTDOWN_DEFAULTS: CountdownConfig = { minutes: 25 }

export function validateCountdownConfig(
  input: unknown,
): { data: CountdownConfig } | { issues: FocusModeIssue[] } {
  if (!isPlainObject(input)) {
    return { issues: [{ path: [], message: `Expected an object, received ${describe(input)}` }] }
  }
  const issues: FocusModeIssue[] = []
  const data: CountdownConfig = {
    minutes: configField(input, 'minutes', 25, 1, 240, issues),
  }
  return issues.length > 0 ? { issues } : { data }
}

/** The running-mode state (persisted by the timer glue, same as its own state). */
export interface FocusModeState {
  strategy: FocusStrategy
  pomodoro: PomodoroConfig
  flowtime: FlowtimeConfig
  countdown: CountdownConfig
  /** Current phase. */
  phase: 'focus' | 'break'
  /** Whether the current break is the long one (pomodoro). */
  longBreak: boolean
  /** Wall-clock end of the current phase. */
  phaseEndsAtMs: number
  /** Completed focus runs since the mode started. */
  completedRuns: number
  /** The bound task (S3-34) - ticks log against it; null = untracked mode. */
  taskId: number | null
}

/**
 * Validate a persisted mode state. Unknown keys are dropped, absent keys take
 * their defaults, and every present value is checked against the same bounds
 * the schema this replaced enforced - so a state that used to throw still
 * throws, and a state that used to be repaired is still repaired.
 */
export function validateFocusModeState(
  input: unknown,
): { data: FocusModeState } | { issues: FocusModeIssue[] } {
  if (!isPlainObject(input)) {
    return { issues: [{ path: [], message: `Expected an object, received ${describe(input)}` }] }
  }
  const raw = input
  const issues: FocusModeIssue[] = []

  const strategy = raw.strategy
  if (typeof strategy !== 'string' || !(FOCUS_STRATEGIES as readonly string[]).includes(strategy)) {
    issues.push({
      path: ['strategy'],
      message: `Invalid enum value. Expected 'pomodoro' | 'flowtime' | 'countdown', received ${describe(strategy)}`,
    })
  }

  const config = <T>(
    key: string,
    validate: (value: unknown) => { data: T } | { issues: FocusModeIssue[] },
    fallback: T,
  ): T => {
    const parsed = validate(raw[key] === undefined ? {} : raw[key])
    if ('issues' in parsed) {
      issues.push(...parsed.issues.map((issue) => ({ ...issue, path: [key, ...issue.path] })))
      return fallback
    }
    return parsed.data
  }

  const pomodoro = config('pomodoro', validatePomodoroConfig, POMODORO_DEFAULTS)
  const flowtime = config('flowtime', validateFlowtimeConfig, FLOWTIME_DEFAULTS)
  const countdown = config('countdown', validateCountdownConfig, COUNTDOWN_DEFAULTS)

  const phase = raw.phase
  if (phase !== 'focus' && phase !== 'break') {
    issues.push({
      path: ['phase'],
      message: `Invalid enum value. Expected 'focus' | 'break', received ${describe(phase)}`,
    })
  }

  const longBreak = raw.longBreak === undefined ? false : raw.longBreak
  if (typeof longBreak !== 'boolean') {
    issues.push({
      path: ['longBreak'],
      message: `Expected boolean, received ${describe(longBreak)}`,
    })
  }

  const endsAt = integerAtLeast(raw.phaseEndsAtMs, ['phaseEndsAtMs'], 1)
  if ('issues' in endsAt) issues.push(...endsAt.issues)

  const completedRuns = integerAtLeast(
    raw.completedRuns === undefined ? 0 : raw.completedRuns,
    ['completedRuns'],
    0,
  )
  if ('issues' in completedRuns) issues.push(...completedRuns.issues)

  const taskIdRaw = raw.taskId === undefined ? null : raw.taskId
  const taskId =
    taskIdRaw === null
      ? ({ data: null } as { data: number | null })
      : integerAtLeast(taskIdRaw, ['taskId'], 1)
  if ('issues' in taskId) issues.push(...taskId.issues)

  if (issues.length > 0) return { issues }

  return {
    data: {
      strategy: strategy as FocusStrategy,
      pomodoro,
      flowtime,
      countdown,
      phase: phase as 'focus' | 'break',
      longBreak: longBreak as boolean,
      phaseEndsAtMs: 'data' in endsAt ? endsAt.data : 0,
      completedRuns: 'data' in completedRuns ? completedRuns.data : 0,
      taskId: 'data' in taskId ? taskId.data : null,
    },
  }
}

/**
 * The state, or the error `.parse` used to throw. The timer glue hands this
 * persisted state it wrote itself, so a throw here means the stored state is
 * corrupt rather than that a user typed something wrong.
 */
export function parseFocusModeState(input: unknown): FocusModeState {
  const parsed = validateFocusModeState(input)
  if ('issues' in parsed) {
    const first = parsed.issues[0]
    throw new Error(
      `Invalid focus mode state at ${first.path.join('.') || '<root>'}: ${first.message}`,
    )
  }
  return parsed.data
}

/** Events `advanceFocusMode` derives (idempotent per transition). */
export const FOCUS_MODE_EVENTS = ['phase_complete', 'long_break_start'] as const

export type FocusModeEvent = (typeof FOCUS_MODE_EVENTS)[number]

/** Strategy defaults for the picker. */
export function defaultFocusModeState(
  strategy: FocusStrategy,
  taskId: number | null,
  nowMs: number,
): FocusModeState {
  const base = parseFocusModeState({
    strategy,
    pomodoro: { ...POMODORO_DEFAULTS },
    flowtime: { ...FLOWTIME_DEFAULTS },
    countdown: { ...COUNTDOWN_DEFAULTS },
    taskId,
    phase: 'focus',
    phaseEndsAtMs: nowMs,
    completedRuns: 0,
  })
  if (strategy === 'countdown') {
    return { ...base, phaseEndsAtMs: nowMs + base.countdown.minutes * 60_000 }
  }
  if (strategy === 'pomodoro') {
    return { ...base, phaseEndsAtMs: nowMs + base.pomodoro.focusMinutes * 60_000 }
  }
  // flowtime: the phase is open-ended — park the end far out; the user
  // completes it manually (`completeFocusRunEarly`).
  return { ...base, phaseEndsAtMs: nowMs + 24 * 60 * 60_000 }
}

/**
 * Reconcile the mode against now (the timer calls this on every tick —
 * same shape as the focus-timer's `advance`). When a phase completes, the
 * NEXT phase starts immediately with its wall-clock end set; the events
 * tell the glue to log/notify. Idempotent at the same instant.
 */
export function advanceFocusMode(
  state: FocusModeState,
  nowMs: number,
): { state: FocusModeState; events: FocusModeEvent[] } {
  // Catch up after a sleep or a throttled tab: roll phases until the current
  // phase ends in the future. A gap longer than MAX_CATCH_UP_PHASES restarts
  // a fresh focus phase at `nowMs` instead of crediting runs nobody did.
  let step = advanceOnce(state, nowMs)
  const events = [...step.events]
  for (let i = 0; i < MAX_CATCH_UP_PHASES && nowMs >= step.state.phaseEndsAtMs; i++) {
    step = advanceOnce(step.state, nowMs)
    events.push(...step.events)
  }
  if (nowMs >= step.state.phaseEndsAtMs) {
    const fresh = defaultFocusModeState(step.state.strategy, step.state.taskId, nowMs)
    return {
      state: { ...fresh, ...pickConfigs(step.state), completedRuns: step.state.completedRuns },
      events,
    }
  }
  return { state: step.state, events }
}

/** Most phase rollovers one tick may apply (a day of 25/5 pomodoro is about 96). */
export const MAX_CATCH_UP_PHASES = 200

function pickConfigs(s: FocusModeState) {
  return { pomodoro: s.pomodoro, flowtime: s.flowtime, countdown: s.countdown }
}

function advanceOnce(
  state: FocusModeState,
  nowMs: number,
): { state: FocusModeState; events: FocusModeEvent[] } {
  const parsed = parseFocusModeState(state)
  const events: FocusModeEvent[] = []

  if (nowMs < parsed.phaseEndsAtMs) return { state: parsed, events }

  // A phase completed. Flowtime focus phases are user-completed, so an
  // auto-complete here only happens for their parked 24h end (treat as a
  // normal pomodoro-style rollover into a minimum break).
  if (parsed.phase === 'focus') {
    const runs = parsed.completedRuns + 1
    if (parsed.strategy === 'pomodoro') {
      const isLong = runs % parsed.pomodoro.longBreakEvery === 0
      const breakMinutes = isLong ? parsed.pomodoro.longBreakMinutes : parsed.pomodoro.breakMinutes
      events.push(
        ...(isLong
          ? (['phase_complete', 'long_break_start'] as const)
          : (['phase_complete'] as const)),
      )
      return {
        state: {
          ...parsed,
          phase: 'break',
          longBreak: isLong,
          completedRuns: runs,
          phaseEndsAtMs: parsed.phaseEndsAtMs + breakMinutes * 60_000,
        },
        events,
      }
    }
    // flowtime + countdown: after focus comes a short pause (a flowtime run
    // that reaches the parked end earns the minimum break — real flowtime
    // breaks are earned via `completeFocusRunEarly`).
    const breakMinutes = parsed.flowtime.minBreakMinutes
    return {
      state: {
        ...parsed,
        phase: 'break',
        longBreak: false,
        completedRuns: runs,
        phaseEndsAtMs: parsed.phaseEndsAtMs + breakMinutes * 60_000,
      },
      events: ['phase_complete'],
    }
  }

  // Break complete → the next focus run starts on the strategy's focus length.
  const focusMinutes =
    parsed.strategy === 'pomodoro'
      ? parsed.pomodoro.focusMinutes
      : parsed.strategy === 'countdown'
        ? parsed.countdown.minutes
        : 24 * 60 // flowtime is open-ended again
  return {
    state: {
      ...parsed,
      phase: 'focus',
      longBreak: false,
      phaseEndsAtMs: parsed.phaseEndsAtMs + focusMinutes * 60_000,
    },
    events,
  }
}

/** Longest break flowtime can earn, however long the run was (proposal: 30 minutes). */
export const MAX_EARNED_BREAK_MINUTES = 30

/**
 * Flowtime's manual stop (S3-32): the earned break = elapsed focus time ×
 * `breakRatioPercent`, floored at `minBreakMinutes`. Throws when there is
 * no elapsed run to earn from (called on the same ms as start).
 */
export function completeFocusRunEarly(
  state: FocusModeState,
  nowMs: number,
): { state: FocusModeState; earnedBreakMinutes: number } {
  const parsed = parseFocusModeState(state)
  if (parsed.phase !== 'focus') {
    throw new Error('completeFocusRunEarly is only valid during a focus phase.')
  }
  if (parsed.strategy !== 'flowtime') {
    throw new Error('completeFocusRunEarly is only valid for the flowtime strategy.')
  }
  const elapsedMs = Math.max(0, nowMs - (parsed.phaseEndsAtMs - 24 * 60 * 60_000))
  const elapsedMinutes = Math.floor(elapsedMs / 60_000)
  const earned = Math.min(
    MAX_EARNED_BREAK_MINUTES,
    Math.max(
      parsed.flowtime.minBreakMinutes,
      Math.floor((elapsedMinutes * parsed.flowtime.breakRatioPercent) / 100),
    ),
  )
  return {
    state: {
      ...parsed,
      phase: 'break',
      longBreak: false,
      completedRuns: parsed.completedRuns + 1,
      phaseEndsAtMs: nowMs + earned * 60_000,
    },
    earnedBreakMinutes: earned,
  }
}

/** Abandon the mode (timer cancelled): the state resets, nothing logged. */
export function cancelFocusMode(state: FocusModeState, nowMs: number): FocusModeState {
  return parseFocusModeState({
    strategy: state.strategy,
    pomodoro: state.pomodoro,
    flowtime: state.flowtime,
    countdown: state.countdown,
    taskId: state.taskId,
    phase: 'focus',
    phaseEndsAtMs: nowMs,
    completedRuns: 0,
  })
}

/**
 * S3-80: the countdown default for a task — its REMAINING estimate
 * (estimate − tracked today), floored at `minMinutes`, null when the task
 * has no estimate (the picker then asks for a length).
 */
export function countdownMinutesFor(
  task: { estimateMs: number | null; timeSpentOnDay: Record<string, number> },
  today: string,
  minMinutes = 5,
): number | null {
  if (task.estimateMs === null) return null
  const spent = task.timeSpentOnDay[today] ?? 0
  const remainingMs = Math.max(0, task.estimateMs - spent)
  if (remainingMs === 0) return minMinutes
  // Clamp into the countdown schema's range (1 to 240) so the picker never builds invalid state.
  return Math.min(240, Math.max(minMinutes, Math.round(remainingMs / 60_000)))
}

/**
 * Max Focus session state machine (pure, runtime-neutral).
 *
 * Extends the static early-exit gate ({@link exitGate} in `./index.ts`) with a
 * full session lifecycle: `locked → cooldown → can_confirm → ended`, an
 * absolute hard cap (locked Phase-1 decision: 4 hours), system-forced unlock
 * reasons, and monotonic-anchor vs wall-clock tamper detection.
 *
 * Why pure: callers (web handler, Rust bridge, Kotlin plugin) own the real
 * clocks and persistence; this module owns the *rules*. Every `advance`
 * carries BOTH a wall-clock reading and a monotonic reading so clock
 * manipulation is detectable — rolling the system clock back moves wall time
 * but not monotonic time, and the divergence trips the tamper gate.
 *
 * Clock sources per platform (callers MUST pass a sleep-inclusive monotonic
 * reading when available, so suspend does not false-positive):
 * - Web/webview: `performance.timeOrigin + performance.now()` vs `Date.now()`.
 * - Windows: `QueryUnbiasedInterruptTime` is sleep-exclusive; prefer
 *   `QueryInterruptTime` (sleep-inclusive) for the anchor.
 * - Android: `SystemClock.elapsedRealtime()` (sleep-inclusive).
 */

/**
 * Reflection cooldown between exit request and confirmation, in seconds.
 * Single source of truth — `./index.ts` re-exports it and {@link exitGate}
 * consumes it, so the gate and this state machine can never drift apart.
 */
export const COOLDOWN_SECONDS = 60

/** Absolute session ceiling (locked Phase-1 decision): 4 hours, extendable up to. */
export const MAX_FOCUS_HARD_CAP_MINUTES = 240

/**
 * How far wall-clock elapsed may drift from monotonic elapsed before the
 * session is declared tampered. Generous enough for NTP slew and OS
 * accounting noise; a deliberate clock rollback/forward moves wall time by
 * minutes, far past this. Tamper classification and friction logging are
 * M2-20's job — this module only detects and ends.
 */
export const CLOCK_TAMPER_TOLERANCE_MS = 5_000

/** Session phases — `ExitGateState` plus an explicit terminal state. */
export type MaxSessionPhase = 'locked' | 'cooldown' | 'can_confirm' | 'ended'

/**
 * Reasons a session can end:
 * - `timer` — natural completion (planned end or hard cap).
 * - `pin` — user-confirmed early exit (cooldown elapsed + PIN verified).
 * - `battery` — battery dropped below the safety threshold (M2-19).
 * - `failure` — watchdog/heartbeat loss; the platform layer gave up (M2-23).
 * - `tamper` — monotonic anchor vs wall-clock mismatch (clock manipulation).
 */
export type SessionUnlockReason = 'timer' | 'pin' | 'battery' | 'failure' | 'tamper'

/** Events derived by {@link advanceSession} (idempotent per transition). */
export const SESSION_EVENTS = ['cooldown_elapsed', 'session_ended'] as const

export type SessionEvent = (typeof SESSION_EVENTS)[number]

/** One validation problem: the field, and what is wrong with it. */
export interface FocusLockIssue {
  path: (string | number)[]
  message: string
}

type Validated<T> = { data: T } | { issues: FocusLockIssue[] }

/** The part of a schema the callers use: `safeParse` reports, `parse` throws. */
export type FocusLockParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: readonly FocusLockIssue[] } }

export interface FocusLockSchema<T> {
  safeParse(raw: unknown): FocusLockParseResult<T>
  parse(raw: unknown): T
}

/**
 * Wraps a plain validator in the shape the callers already use. `readJson` asks a body schema for
 * `safeParse` and reads `success`, `data` and the issues; `parse` throws. A hand-written validator
 * satisfies that, so these modules can stop being zod without a caller changing.
 */
export function asFocusLockSchema<T>(validate: (raw: unknown) => Validated<T>): FocusLockSchema<T> {
  return {
    safeParse(raw: unknown) {
      const parsed = validate(raw)
      if ('issues' in parsed) return { success: false, error: { issues: parsed.issues } }
      return { success: true, data: parsed.data }
    },
    parse(raw: unknown): T {
      const parsed = validate(raw)
      if ('issues' in parsed) {
        const first = parsed.issues[0]
        const where = first.path.length > 0 ? first.path.join('.') : '(root)'
        throw new Error(`Invalid focus-lock input at ${where}: ${first.message}`)
      }
      return parsed.data
    },
  }
}

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/** `z.number().finite().nonnegative()` — NaN and the infinities are refused, not clamped. */
function isEpochMs(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

/** `z.number().nullable()` — a finite number, or null. A missing key is still an issue. */
function isEpochMsOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value))
}

function readEpochMs(
  raw: Record<string, unknown>,
  field: string,
  issues: FocusLockIssue[],
): number | undefined {
  const value = raw[field]
  if (!isEpochMs(value)) {
    issues.push({ path: [field], message: 'Expected a finite, non-negative number' })
    return undefined
  }
  return value
}

function readNullableEpochMs(
  raw: Record<string, unknown>,
  field: string,
  issues: FocusLockIssue[],
): number | null | undefined {
  const value = raw[field]
  if (!isEpochMsOrNull(value)) {
    issues.push({ path: [field], message: 'Expected a finite, non-negative number or null' })
    return undefined
  }
  return value
}

function readSessionId(
  raw: Record<string, unknown>,
  issues: FocusLockIssue[],
): string | undefined {
  const value = raw.sessionId
  if (typeof value !== 'string') {
    issues.push({ path: ['sessionId'], message: 'Expected a string' })
    return undefined
  }
  if (value.length < 1) {
    issues.push({ path: ['sessionId'], message: 'String must contain at least 1 character(s)' })
    return undefined
  }
  if (value.length > 100) {
    issues.push({ path: ['sessionId'], message: 'String must contain at most 100 character(s)' })
    return undefined
  }
  return value
}

function readMinutes(
  raw: Record<string, unknown>,
  field: string,
  min: number,
  issues: FocusLockIssue[],
): number | undefined {
  const value = raw[field]
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    issues.push({ path: [field], message: 'Expected an integer' })
    return undefined
  }
  if (value < min) {
    issues.push({ path: [field], message: `Number must be greater than or equal to ${min}` })
    return undefined
  }
  if (value > MAX_FOCUS_HARD_CAP_MINUTES) {
    issues.push({
      path: [field],
      message: `Number must be less than or equal to ${MAX_FOCUS_HARD_CAP_MINUTES}`,
    })
    return undefined
  }
  return value
}

/** One paired clock reading — wall clock and monotonic, captured together. */
export interface SessionClock {
  /** Wall-clock reading in epoch ms (`Date.now()`). */
  wallMs: number
  /** Monotonic reading in ms since an arbitrary anchor (`performance.now()`-family). */
  monoMs: number
}

export function validateSessionClock(raw: unknown): Validated<SessionClock> {
  if (!isPlainObject(raw)) return { issues: [{ path: [], message: 'Expected an object' }] }
  const issues: FocusLockIssue[] = []
  const wallMs = readEpochMs(raw, 'wallMs', issues)
  const monoMs = readEpochMs(raw, 'monoMs', issues)
  if (issues.length > 0) return { issues }
  return { data: { wallMs: wallMs as number, monoMs: monoMs as number } }
}

export const sessionClockSchema = asFocusLockSchema(validateSessionClock)

/** Persisted session record — M2-03 maps this 1:1 onto `max_focus_sessions`. */
export interface MaxFocusSession {
  sessionId: string
  /** Wall-clock ms at session start (epoch). */
  startedAtMs: number
  /** Wall-clock deadline of the planned block (epoch ms). */
  plannedEndMs: number
  /** Absolute ceiling: `startedAtMs + MAX_FOCUS_HARD_CAP_MINUTES * 60_000`. */
  hardCapAtMs: number
  /** Monotonic reading captured at start — the tamper anchor. */
  monoAnchorMs: number
  state: MaxSessionPhase
  /** Wall-clock ms of the early-exit request (null while none pending). */
  exitRequestedAtMs: number | null
  /** Wall-clock ms the cooldown ends (null while none pending). */
  cooldownEndsAtMs: number | null
  /** Why the session ended (null while running). */
  unlockReason: SessionUnlockReason | null
  /** Wall-clock ms the session reached `ended` (null while running). */
  endedAtMs: number | null
}

const SESSION_PHASES: readonly MaxSessionPhase[] = ['locked', 'cooldown', 'can_confirm', 'ended']

const UNLOCK_REASONS: readonly SessionUnlockReason[] = [
  'timer',
  'pin',
  'battery',
  'failure',
  'tamper',
]

export function validateMaxFocusSession(raw: unknown): Validated<MaxFocusSession> {
  if (!isPlainObject(raw)) return { issues: [{ path: [], message: 'Expected an object' }] }
  const issues: FocusLockIssue[] = []
  const sessionId = readSessionId(raw, issues)
  const startedAtMs = readEpochMs(raw, 'startedAtMs', issues)
  const plannedEndMs = readEpochMs(raw, 'plannedEndMs', issues)
  const hardCapAtMs = readEpochMs(raw, 'hardCapAtMs', issues)
  const monoAnchorMs = readEpochMs(raw, 'monoAnchorMs', issues)
  const state = raw.state
  if (typeof state !== 'string' || !SESSION_PHASES.includes(state as MaxSessionPhase)) {
    issues.push({ path: ['state'], message: `Expected one of ${SESSION_PHASES.join(' | ')}` })
  }
  const exitRequestedAtMs = readNullableEpochMs(raw, 'exitRequestedAtMs', issues)
  const cooldownEndsAtMs = readNullableEpochMs(raw, 'cooldownEndsAtMs', issues)
  const rawUnlockReason = raw.unlockReason
  let unlockReason: SessionUnlockReason | null = null
  if (rawUnlockReason !== null) {
    if (
      typeof rawUnlockReason !== 'string' ||
      !UNLOCK_REASONS.includes(rawUnlockReason as SessionUnlockReason)
    ) {
      issues.push({
        path: ['unlockReason'],
        message: `Expected one of ${UNLOCK_REASONS.join(' | ')} or null`,
      })
    } else {
      unlockReason = rawUnlockReason as SessionUnlockReason
    }
  }
  const endedAtMs = readNullableEpochMs(raw, 'endedAtMs', issues)
  if (issues.length > 0) return { issues }
  // The one cross-field rule: a planned end past the hard cap is refused, so a
  // hand-built session can never outlive its own ceiling.
  if ((plannedEndMs as number) > (hardCapAtMs as number)) {
    return { issues: [{ path: [], message: 'plannedEndMs must not exceed the hard cap' }] }
  }
  return {
    data: {
      sessionId: sessionId as string,
      startedAtMs: startedAtMs as number,
      plannedEndMs: plannedEndMs as number,
      hardCapAtMs: hardCapAtMs as number,
      monoAnchorMs: monoAnchorMs as number,
      state: state as MaxSessionPhase,
      exitRequestedAtMs: exitRequestedAtMs as number | null,
      cooldownEndsAtMs: cooldownEndsAtMs as number | null,
      unlockReason,
      endedAtMs: endedAtMs as number | null,
    },
  }
}

export const maxFocusSessionSchema = asFocusLockSchema(validateMaxFocusSession)

/** Start input — bounds mirror `maxFocusStartSchema` (10 min … hard cap). */
export interface MaxSessionStartInput {
  sessionId: string
  startedAtMs: number
  minutes: number
  monoAnchorMs: number
}

export function validateMaxSessionStart(raw: unknown): Validated<MaxSessionStartInput> {
  if (!isPlainObject(raw)) return { issues: [{ path: [], message: 'Expected an object' }] }
  const issues: FocusLockIssue[] = []
  const sessionId = readSessionId(raw, issues)
  const startedAtMs = readEpochMs(raw, 'startedAtMs', issues)
  const minutes = readMinutes(raw, 'minutes', 10, issues)
  const monoAnchorMs = readEpochMs(raw, 'monoAnchorMs', issues)
  if (issues.length > 0) return { issues }
  return {
    data: {
      sessionId: sessionId as string,
      startedAtMs: startedAtMs as number,
      minutes: minutes as number,
      monoAnchorMs: monoAnchorMs as number,
    },
  }
}

export const maxSessionStartSchema = asFocusLockSchema(validateMaxSessionStart)

/** Extend input — extra minutes clamped by {@link MAX_FOCUS_HARD_CAP_MINUTES}. */
export interface MaxSessionExtendInput {
  extraMinutes: number
}

export function validateMaxSessionExtend(raw: unknown): Validated<MaxSessionExtendInput> {
  if (!isPlainObject(raw)) return { issues: [{ path: [], message: 'Expected an object' }] }
  const issues: FocusLockIssue[] = []
  const extraMinutes = readMinutes(raw, 'extraMinutes', 1, issues)
  if (issues.length > 0) return { issues }
  return { data: { extraMinutes: extraMinutes as number } }
}

export const maxSessionExtendSchema = asFocusLockSchema(validateMaxSessionExtend)

/** Result of {@link advanceSession} — mirrors the focus-timer advance shape. */
export interface SessionAdvance {
  session: MaxFocusSession
  events: SessionEvent[]
}

/** Internal: terminal transition, shared by every unlock path. */
function endSession(
  session: MaxFocusSession,
  reason: SessionUnlockReason,
  wallMs: number,
): MaxFocusSession {
  return { ...session, state: 'ended', unlockReason: reason, endedAtMs: wallMs }
}

/**
 * Starts a Max Focus session in the `locked` state.
 *
 * `plannedEndMs` is derived from `minutes` (≤ hard cap by schema), so the
 * hard cap can never be exceeded at start; extensions are clamped in
 * {@link extendMaxSession}.
 */
export function startMaxFocusSession(input: MaxSessionStartInput): MaxFocusSession {
  const parsed = maxSessionStartSchema.parse(input)
  const hardCapAtMs = parsed.startedAtMs + MAX_FOCUS_HARD_CAP_MINUTES * 60_000
  return {
    sessionId: parsed.sessionId,
    startedAtMs: parsed.startedAtMs,
    plannedEndMs: parsed.startedAtMs + parsed.minutes * 60_000,
    hardCapAtMs,
    monoAnchorMs: parsed.monoAnchorMs,
    state: 'locked',
    exitRequestedAtMs: null,
    cooldownEndsAtMs: null,
    unlockReason: null,
    endedAtMs: null,
  }
}

/**
 * Reconciles the session against a paired clock reading. Idempotent:
 * repeated advances at the same instant produce no further events.
 *
 * Transition order (deliberate):
 * 1. tamper — clock divergence ends immediately, before any other rule,
 *    so a manipulated clock cannot also masquerade as a natural end;
 * 2. time end — planned end or hard cap, reason `timer` (even mid-cooldown);
 * 3. cooldown progression — `cooldown → can_confirm`.
 */
export function advanceSession(session: MaxFocusSession, clock: SessionClock): SessionAdvance {
  const { wallMs, monoMs } = sessionClockSchema.parse(clock)
  const events: SessionEvent[] = []

  if (session.state === 'ended') {
    return { session, events }
  }

  // 1. Monotonic anchor vs wall clock. Both deltas measure the same real
  //    interval from session start; a divergence past the tolerance means
  //    the wall clock was moved.
  const wallElapsed = wallMs - session.startedAtMs
  const monoElapsed = monoMs - session.monoAnchorMs
  if (Math.abs(wallElapsed - monoElapsed) > CLOCK_TAMPER_TOLERANCE_MS) {
    return { session: endSession(session, 'tamper', wallMs), events: ['session_ended'] }
  }

  // 2. Natural end — planned end and hard cap both fire reason `timer`
  //    (the record keeps hardCapAtMs so callers can tell them apart).
  if (wallMs >= session.plannedEndMs || wallMs >= session.hardCapAtMs) {
    return { session: endSession(session, 'timer', wallMs), events: ['session_ended'] }
  }

  // 3. Cooldown elapsed → the user may confirm (PIN + reflection) the exit.
  if (
    session.state === 'cooldown' &&
    session.cooldownEndsAtMs !== null &&
    wallMs >= session.cooldownEndsAtMs
  ) {
    events.push('cooldown_elapsed')
    return { session: { ...session, state: 'can_confirm' }, events }
  }

  return { session, events }
}

/**
 * Opens the early-exit flow: `locked → cooldown`.
 *
 * Anti-gaming rules baked in:
 * - re-requesting while in `cooldown` keeps the EARLIEST request — a
 *   re-request can never push the cooldown later;
 * - requesting while in `can_confirm` changes nothing (already past it);
 * - a request on an `ended` session is a no-op.
 */
export function requestSessionExit(session: MaxFocusSession, clock: SessionClock): MaxFocusSession {
  const { wallMs } = sessionClockSchema.parse(clock)
  if (session.state === 'ended') return session
  if (session.state !== 'locked') return session
  return {
    ...session,
    state: 'cooldown',
    exitRequestedAtMs: wallMs,
    cooldownEndsAtMs: wallMs + COOLDOWN_SECONDS * 1000,
  }
}

/**
 * Confirms the early exit: `can_confirm → ended` with reason `pin`.
 *
 * Requires BOTH the elapsed cooldown (state must be `can_confirm` — the
 * 60-second reflection is not bypassable, even with a verified PIN) and a
 * verified PIN (M2-02 vault; verification happens at the boundary, this
 * module only consumes the verdict). Any other state or an unverified PIN
 * returns the session unchanged.
 */
export function confirmSessionExit(
  session: MaxFocusSession,
  clock: SessionClock,
  args: { pinVerified: boolean },
): MaxFocusSession {
  const { wallMs } = sessionClockSchema.parse(clock)
  if (session.state !== 'can_confirm' || !args.pinVerified) return session
  return endSession(session, 'pin', wallMs)
}

/**
 * System-forced immediate unlock (battery threshold, watchdog failure).
 * Deliberately does NOT accept `pin` (must traverse the cooldown) or
 * `timer` (natural end belongs to {@link advanceSession}) — the union type
 * makes the invalid calls unrepresentable.
 */
export function forceUnlockSession(
  session: MaxFocusSession,
  clock: SessionClock,
  reason: 'battery' | 'failure' | 'tamper',
): MaxFocusSession {
  const { wallMs } = sessionClockSchema.parse(clock)
  if (session.state === 'ended') return session
  return endSession(session, reason, wallMs)
}

/**
 * Extends the planned end of a running session, clamped to the hard cap.
 * Allowed only while `locked` — extending mid-exit-flow or mid-cooldown
 * would let a session outrun its own reflection gate. Returns the session
 * unchanged when the state is not `locked` (the caller surfaces the error).
 */
export function extendMaxSession(
  session: MaxFocusSession,
  clock: SessionClock,
  input: MaxSessionExtendInput,
): MaxFocusSession {
  // Validate the paired clock for consistency with the other mutators; the
  // extension math itself keys off plannedEndMs, not the current instant.
  sessionClockSchema.parse(clock)
  const { extraMinutes } = maxSessionExtendSchema.parse(input)
  if (session.state !== 'locked') return session
  const proposed = session.plannedEndMs + extraMinutes * 60_000
  return {
    ...session,
    plannedEndMs: Math.min(proposed, session.hardCapAtMs),
  }
}

// ─── Update-apply gate (O1-06) ──────────────────────────────────────────────

/** Result of {@link updateApplyGate} — why the updater may or may not apply. */
export interface UpdateApplyDecision {
  /** True when the updater may promote/apply a pending update now. */
  allowed: boolean
  /** `no-session`/`session-ended` → allowed; `session-active` → blocked. */
  reason: 'no-session' | 'session-ended' | 'session-active'
}

/**
 * Whether the updater may apply (promote + restart) a pending update now.
 *
 * Locked Phase-1 policy: ask-first, apply on restart — and NEVER while a Max
 * Focus session is active. Applying swaps the webview payload under a lock,
 * which can kill the session machinery mid-flight; an `ended` session has
 * nothing left to protect, so it does not block.
 *
 * Pure so both the client service and the native layer run the identical
 * rule — the Rust mirror is `can_apply_update` in
 * `apps/native/src-tauri/src/update.rs`.
 */
export function updateApplyGate(session: MaxFocusSession | null): UpdateApplyDecision {
  if (!session) return { allowed: true, reason: 'no-session' }
  if (session.state === 'ended') return { allowed: true, reason: 'session-ended' }
  return { allowed: false, reason: 'session-active' }
}

// ─── Tamper detection (M2-20) ────────────────────────────────────────────────

/**
 * Returns the required permissions MISSING from the platform-reported
 * `granted` list (case-insensitive, whitespace-trimmed — Android names like
 * `SYSTEM_ALERT_WINDOW` arrive in whatever case the plugin reports).
 *
 * The platform layer (Rust/Kotlin bridges) polls its permission state each
 * tick; a non-empty result means the user revoked something mid-session and
 * the caller MUST end immediately with
 * `forceUnlockSession(session, clock, 'tamper')` — after which the handler
 * logs {@link tamperFrictionReason} into `friction_events` (append-only).
 * Clock-change tamper detection lives in {@link advanceSession} (monotonic
 * anchor vs wall clock); this function covers the permission half of M2-20.
 */
export function missingRequiredPermissions(
  granted: readonly string[],
  required: readonly string[],
): string[] {
  const have = new Set(granted.map((g) => g.trim().toLowerCase()))
  return required.filter((r) => !have.has(r.trim().toLowerCase()))
}

/**
 * Human-readable reason for the friction log after a tamper end.
 * - missing permissions → "permissions revoked: a, b";
 * - empty list → the clock-tamper case (already detected by
 *   {@link advanceSession}'s monotonic-anchor divergence).
 */
export function tamperFrictionReason(missing: readonly string[]): string {
  if (missing.length === 0) {
    return 'clock tamper: wall clock diverged from the monotonic anchor'
  }
  return `permissions revoked: ${missing.join(', ')}`
}

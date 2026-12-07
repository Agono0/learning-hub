/**
 * Max Focus session resume (M2-24) — the persisted-session contract that
 * makes a reboot or a killed app "not an exit".
 *
 * Flow: when a Max Focus session starts, the web layer saves the machine's
 * session fields + allowlist device-locally (`resumeExpected: true`). After a
 * reboot (MaxFocusBootReceiver relaunches the app, M2-14) or a kill-and-relaunch,
 * `resumeMaxFocusSession` decides whether the session should re-apply:
 *
 * - Past `plannedEndMs` (or `hardCapAtMs`) → `null`, the session is over —
 *   the report card (M2-34) shows what happened instead.
 * - Still inside the window → a FRESH machine session for the REMAINING
 *   time: wall-clock deadlines are preserved exactly, and the monotonic
 *   anchor is re-based to NOW — after a reboot the monotonic clock restarted,
 *   so carrying the old anchor would trip the tamper gate (M2-20) instantly
 *   and falsely. Re-basing is the honest contract: pre-boot wall-clock
 *   manipulation is undetectable by monotonic means (documented in
 *   docs/LIMITATIONS.md), post-resume manipulation still is.
 *
 * Pure + runtime-neutral; the web layer owns the device-local persistence
 * (localStorage, same pattern as update settings) and the native re-apply
 * (`focus_session_apply` → lock windows + guards, M2-23).
 */
import {
  asFocusLockSchema,
  sessionClockSchema,
  type FocusLockIssue,
  type MaxFocusSession,
  type SessionClock,
} from './session'

/**
 * The persisted session record (device-local JSON). Machine fields mirror
 * `MaxFocusSession` (M2-01); `allowedApps` is the ENFORCED allowlist
 * (emergency dialer merged in, M2-15); `resumeExpected` distinguishes "a
 * session is running" from "a session ended normally" — only true records
 * resume.
 */
export interface PersistedMaxFocusSession {
  sessionId: string
  startedAtMs: number
  plannedEndMs: number
  hardCapAtMs: number
  allowedApps: string[]
  savedAtMs: number
  resumeExpected: true
}

const ALLOWED_APPS_MAX = 200

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/** `z.number().finite().nonnegative()` — NaN and the infinities are refused, not clamped. */
function isEpochMs(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

/**
 * Validate one persisted record. A field that is missing, negative, non-finite, or not the type the
 * record promises is an issue; `resumeExpected` must be the literal `true`, because a record that
 * does not claim a running session has nothing to resume.
 */
export function validatePersistedMaxFocusSession(
  raw: unknown,
): { data: PersistedMaxFocusSession } | { issues: FocusLockIssue[] } {
  if (!isPlainObject(raw)) return { issues: [{ path: [], message: 'Expected an object' }] }
  const issues: FocusLockIssue[] = []

  let sessionId: string | undefined
  if (typeof raw.sessionId !== 'string') {
    issues.push({ path: ['sessionId'], message: 'Expected a string' })
  } else if (raw.sessionId.length < 1) {
    issues.push({ path: ['sessionId'], message: 'String must contain at least 1 character(s)' })
  } else if (raw.sessionId.length > 100) {
    issues.push({ path: ['sessionId'], message: 'String must contain at most 100 character(s)' })
  } else {
    sessionId = raw.sessionId
  }

  const epochFields = ['startedAtMs', 'plannedEndMs', 'hardCapAtMs', 'savedAtMs'] as const
  const epochs: Record<string, number> = {}
  for (const field of epochFields) {
    const value = raw[field]
    if (!isEpochMs(value)) {
      issues.push({ path: [field], message: 'Expected a finite, non-negative number' })
    } else {
      epochs[field] = value
    }
  }

  let allowedApps: string[] | undefined
  if (!Array.isArray(raw.allowedApps)) {
    issues.push({ path: ['allowedApps'], message: 'Expected an array' })
  } else if (raw.allowedApps.length > ALLOWED_APPS_MAX) {
    issues.push({
      path: ['allowedApps'],
      message: `Array must contain at most ${ALLOWED_APPS_MAX} element(s)`,
    })
  } else {
    const apps: string[] = []
    for (let i = 0; i < raw.allowedApps.length; i += 1) {
      const entry = raw.allowedApps[i]
      if (typeof entry !== 'string' || entry.length < 1) {
        issues.push({
          path: ['allowedApps', i],
          message: 'String must contain at least 1 character(s)',
        })
      } else {
        apps.push(entry)
      }
    }
    if (apps.length === raw.allowedApps.length) allowedApps = apps
  }

  if (raw.resumeExpected !== true) {
    issues.push({ path: ['resumeExpected'], message: 'Expected true' })
  }

  if (issues.length > 0) return { issues }
  return {
    data: {
      sessionId: sessionId as string,
      startedAtMs: epochs.startedAtMs,
      plannedEndMs: epochs.plannedEndMs,
      hardCapAtMs: epochs.hardCapAtMs,
      allowedApps: allowedApps as string[],
      savedAtMs: epochs.savedAtMs,
      resumeExpected: true,
    },
  }
}

/** The persisted session record (device-local JSON), validated without zod. */
export const persistedMaxFocusSessionSchema = asFocusLockSchema(validatePersistedMaxFocusSession)

/**
 * Decide + build the resumed session for the remaining window.
 *
 * Returns `null` when there is nothing to resume (window over, invalid
 * persisted record, or a record whose planned end exceeds its hard cap —
 * corrupt/tampered persistence fails CLOSED: no resume rather than a wrong
 * lock). The returned session is a valid M2-01 machine session anchored to
 * the CURRENT clock reading, ready for `advanceSession` and the native
 * re-apply.
 */
export function resumeMaxFocusSession(
  persisted: PersistedMaxFocusSession,
  clock: SessionClock,
): MaxFocusSession | null {
  const record = persistedMaxFocusSessionSchema.safeParse(persisted)
  if (!record.success) return null
  const { wallMs, monoMs } = sessionClockSchema.parse(clock)

  const data = record.data
  // Corrupt persistence must fail closed, never lock someone wrongly.
  if (data.plannedEndMs > data.hardCapAtMs) return null
  // Window over while the device was off/killed → session complete.
  if (wallMs >= data.plannedEndMs || wallMs >= data.hardCapAtMs) return null

  return {
    sessionId: data.sessionId,
    // The machine session restarts NOW: fresh monotonic anchor (see header),
    // original wall deadlines preserved — the user loses no locked time.
    startedAtMs: wallMs,
    plannedEndMs: data.plannedEndMs,
    hardCapAtMs: data.hardCapAtMs,
    monoAnchorMs: monoMs,
    state: 'locked',
    exitRequestedAtMs: null,
    cooldownEndsAtMs: null,
    unlockReason: null,
    endedAtMs: null,
  }
}

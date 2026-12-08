/**
 * /api/focus/max/exit — Early exit state machine for Max Focus sessions.
 *
 * Implements a strict 60-second reflection delay, PIN verification (M2-02
 * vault, M2-04 handler) and friction event logging:
 * POST { action: 'request' }  — triggers the 60s cooldown.
 * POST { action: 'confirm', reflection, pin, vault } — confirms after the
 *   cooldown completes; the PIN is verified against the vault record with the
 *   core PBKDF2 `verifyPin`, so a reflection alone can never break the lock.
 *   Vault + PIN arrive per request — the vault is device-local by design
 *   (created once client-side via core `createPinVault`, kept in webview
 *   storage; M2-02's brief stores it outside the synced settings row).
 * POST { action: 'cancel' }   — aborts exit request, logging a resistance win.
 *
 * Failed PIN attempts are rate-limited per session (5 within 5 minutes → 429),
 * and the counter lives on the session row (LOK-905), so a server restart no
 * longer resets it and reaching the limit writes one friction row. This is
 * friction, not adversary resistance — the honest threat model lives in
 * docs/LIMITATIONS.md; the append-only friction log is the durable record.
 *
 * Every refusal carries a stable `code` next to the English message (LOK-502),
 * so a client can pick its own wording without matching text: pin_required,
 * pin_incorrect, pin_rate_limited, cooldown_active, exit_rejected,
 * unknown_action. The message stays the fallback for older clients.
 */
import { focusExitActionSchema, verifyPin } from '@learning-hub/core/focus-lock'
import {
  cancelMaxFocusEarlyExit,
  clearMaxFocusPinAttempts,
  confirmMaxFocusEarlyExit,
  getActiveFocusLock,
  getMaxFocusPinAttempts,
  recordMaxFocusPinFailure,
  requestMaxFocusEarlyExit,
} from '@learning-hub/db/repos/focus-lock'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { safeMessage } from '../../../errors'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

/** Failed PIN attempts allowed per session inside the window before 429. */
const MAX_PIN_ATTEMPTS = 5

/** Rolling window for the failed-attempt counter (ms). */
const PIN_ATTEMPT_WINDOW_MS = 5 * 60_000

/**
 * Current limiter state for a session, read from the session row (LOK-905).
 * The count and the window start are columns, so a server restart no longer
 * hands out five fresh guesses.
 */
function pinLockInfo(sessionId: number): { lockedOut: boolean; retryAfterSec: number } {
  if (!sessionId) return { lockedOut: false, retryAfterSec: 0 }
  const { failures, windowStart } = getMaxFocusPinAttempts(sessionId)
  if (!windowStart) return { lockedOut: false, retryAfterSec: 0 }
  const startedAt = Date.parse(windowStart)
  if (!Number.isFinite(startedAt) || Date.now() - startedAt > PIN_ATTEMPT_WINDOW_MS) {
    return { lockedOut: false, retryAfterSec: 0 }
  }
  return {
    lockedOut: failures >= MAX_PIN_ATTEMPTS,
    retryAfterSec: Math.ceil((startedAt + PIN_ATTEMPT_WINDOW_MS - Date.now()) / 1000),
  }
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, focusExitActionSchema)

  try {
    if (body.action === 'request') {
      const res = requestMaxFocusEarlyExit()
      return Response.json({ ok: true, lock: res.lock })
    }

    if (body.action === 'confirm') {
      // The PIN gate is mandatory: the exit handler owns verification; the
      // vault record itself stays on the device that created it.
      if (!body.pin || !body.vault) {
        throw new ApiError(
          400,
          'PIN verification is required to confirm an early exit.',
          undefined,
          'pin_required',
        )
      }
      const sessionId = getActiveFocusLock().sessionId ?? 0
      const lockInfo = pinLockInfo(sessionId)
      if (lockInfo.lockedOut) {
        return Response.json(
          {
            ok: false,
            code: 'pin_rate_limited',
            error: `That was too many PIN attempts. Try again in ${lockInfo.retryAfterSec}s.`,
            retryAfterSec: lockInfo.retryAfterSec,
          },
          { status: 429, headers: { 'retry-after': String(lockInfo.retryAfterSec) } },
        )
      }

      const verified = await verifyPin(body.vault, body.pin)
      if (!verified) {
        // Persisted per session; reaching the limit writes one friction row.
        recordMaxFocusPinFailure(sessionId, {
          windowMs: PIN_ATTEMPT_WINDOW_MS,
          maxAttempts: MAX_PIN_ATTEMPTS,
        })
        throw new ApiError(
          401,
          'That PIN did not match. The exit stays locked.',
          undefined,
          'pin_incorrect',
        )
      }
      clearMaxFocusPinAttempts(sessionId)

      const res = confirmMaxFocusEarlyExit(body.reflection)
      return Response.json({
        ok: true,
        session: res.session,
        lock: res.lock,
      })
    }

    if (body.action === 'cancel') {
      const res = cancelMaxFocusEarlyExit()
      return Response.json({ ok: true, lock: res.lock })
    }

    return Response.json(
      { ok: false, code: 'unknown_action', error: 'Unknown action' },
      { status: 400 },
    )
  } catch (err) {
    if (err instanceof ApiError) throw err
    const message = err instanceof Error ? err.message : String(err)
    // The repo's reflection-gate refusal is a conflict, not a malformed body.
    const isConflict = message.includes('cooldown') || message.includes('Invalid early exit state')
    return Response.json(
      { ok: false, code: isConflict ? 'cooldown_active' : 'exit_rejected', error: safeMessage(err) },
      { status: isConflict ? 409 : 400 },
    )
  }
})

/**
 * /api/focus/max — Max Focus Mode session activation and lock status.
 *
 * GET: returns the current lock state, active allowlist, cooldown info and the
 * persisted M2-03 lock columns (state / tier / hardCapAt).
 * POST: initiates a deep commitment lock with a frozen allowlist snapshot and
 * the machine's starting phase — the row is stamped `state: 'locked'`, the
 * absolute 4h hard cap and, when the platform layer already knows it, the
 * enforcement tier (M2-03).
 */
import {
  FOCUS_TIERS,
  type FocusSessionTier,
  isValidNonce,
  maxFocusStartSchema,
  normalizeProofDomains,
  signLockProof,
} from '@learning-hub/core/focus-lock'
import {
  getActiveFocusLock,
  getFocusBridgeToken,
  startMaxFocusSession,
} from '@learning-hub/db/repos/focus-lock'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { safeMessage } from '../../errors'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'study.state'],
} as const

/**
 * Start boundary — the core validator plus the optional enforcement tier.
 *
 * The tier is read off the raw object after the core check rather than composed into a schema:
 * `maxFocusStartSchema` is a plain validator now (#6933), so the extra field is a second step here
 * instead of an `.extend`, and the two errors keep their own field paths.
 */
const startSchema = {
  safeParse(raw: unknown) {
    const base = maxFocusStartSchema.safeParse(raw)
    if (!base.success) return base
    const tier = typeof raw === 'object' && raw !== null ? (raw as { tier?: unknown }).tier : undefined
    if (tier === undefined) return { success: true as const, data: base.data }
    if (typeof tier !== 'string' || !(FOCUS_TIERS as readonly string[]).includes(tier)) {
      return {
        success: false as const,
        error: {
          issues: [{ path: ['tier'], message: `Expected one of ${FOCUS_TIERS.join(', ')}` }],
        },
      }
    }
    return { success: true as const, data: { ...base.data, tier: tier as FocusSessionTier } }
  },
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const lock = getActiveFocusLock()
  // Optional signed proof for the companion extension's web fallback. The nonce is validated
  // before anything is signed; the pairing token is only read (never created) and never returned.
  // Omitted when there is no nonce, no bridge row, or a lock that cannot be represented.
  const nonce = new URL(req.url).searchParams.get('nonce')
  let proof: Awaited<ReturnType<typeof signLockProof>> | undefined
  if (nonce !== null && isValidNonce(nonce)) {
    const token = getFocusBridgeToken()
    const domains = normalizeProofDomains(lock.allowlist.domains)
    if (token && domains) {
      try {
        proof = await signLockProof(token, {
          nonce,
          nowMs: Date.now(),
          lock: {
            // A session with no end (standard mode) is not something the extension enforces.
            active: lock.active && lock.endsAt !== null,
            endsAt: lock.endsAt,
            hardCapAt: lock.hardCapAt ?? null,
            domains,
          },
        })
      } catch {
        proof = undefined
      }
    }
  }
  return Response.json({
    ok: true,
    ...lock,
    lock,
    ...(proof ? { proof } : {}),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, startSchema)
  try {
    const result = startMaxFocusSession(body)
    return Response.json(
      {
        ok: true,
        session: result.session,
        lock: result.lock,
      },
      { status: 201 },
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const isConflict = message.includes('already in progress')
    return Response.json({ ok: false, error: safeMessage(err) }, { status: isConflict ? 409 : 400 })
  }
})

/**
 * Vault relock policy (spec 27.107, ENC-1052 and ENC-1053).
 *
 * GET /api/vault/relock-policy — the idle choices and their default, the background period and its
 * deferral ceiling, and the two sentences that admit the cost of each. It reads the core module, so
 * the settings screen cannot drift from the rules.
 */
import {
  BACKGROUND_DEFAULT_MS,
  IDLE_DEFAULT_MS,
  IDLE_MAX_MS,
  IDLE_MIN_MS,
  PICKER_HOLD_MS,
} from '@learning-hub/core/private-vault/relock'
import { withRoute } from '@/lib/api'

/** The six offered pauses, filtered by the bounds the rules module owns. */
const IDLE_CHOICES_MS = [30_000, 60_000, 120_000, 300_000, 900_000, 1_800_000].filter(
  (ms) => ms >= IDLE_MIN_MS && ms <= IDLE_MAX_MS,
)

export const GET = withRoute(async () =>
  Response.json({
    idle: { choices: IDLE_CHOICES_MS, defaultMs: IDLE_DEFAULT_MS },
    background: { defaultMs: BACKGROUND_DEFAULT_MS, maxDeferralMs: PICKER_HOLD_MS },
    limits: { idleKey: 'relock.limit.idle', zeroKey: 'relock.limit.zero' },
  }),
)

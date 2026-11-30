/**
 * Vault relock policy (spec 27.107, ENC-1052 and ENC-1053).
 *
 * GET /api/vault/relock-policy — the idle choices and their default, the background period and its
 * deferral ceiling, and the two sentences that admit the cost of each. It reads the core module, so
 * the settings screen cannot drift from the rules.
 */
import {
  BACKGROUND_DEFAULT_MS,
  BACKGROUND_DEFERRAL_MS,
  IDLE_BALANCE_KEY,
  IDLE_CHOICES_MS,
  IDLE_DEFAULT_MS,
  ZERO_PERIOD_KEY,
} from '@learning-hub/core/vault/relock'
import { withRoute } from '@/lib/api'

export const GET = withRoute(async () =>
  Response.json({
    idle: { choices: [...IDLE_CHOICES_MS], defaultMs: IDLE_DEFAULT_MS },
    background: { defaultMs: BACKGROUND_DEFAULT_MS, maxDeferralMs: BACKGROUND_DEFERRAL_MS },
    limits: { idleKey: IDLE_BALANCE_KEY, zeroKey: ZERO_PERIOD_KEY },
  }),
)

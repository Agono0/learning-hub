/**
 * Metering for hosted AI requests (USE-001 rule 7; ENT-003; the `ai_requests_monthly` limit).
 *
 * An event meter, not a level: the month's count is read, the cap is checked before the model is
 * called, and the count moves by one only after the call returned. USE-001 rule 7 is the reason for
 * that order: "AI quota counts requests that were served, not requests that were refused for a bad
 * input", so a request that fails on the way in, or that the provider refuses, never bills.
 *
 * Every AI route reaches the model through `requireAI()` in `lib/ai.ts`, and that function wraps the
 * client it returns with {@link meteredAIClient}, so a route cannot call the model without passing
 * through the check and the count.
 */
import { checkHostedWrite } from '@learning-hub/core/plans'
import { METERS, windowFor } from '@learning-hub/core/usage'
import type { AIClient } from '@learning-hub/core/ai'
import {
  incrementMeter,
  LOCAL_WORKSPACE_ID,
  readMeter,
  resolveWorkspaceEntitlements,
} from '@learning-hub/db/repos/plans-usage'
import { ApiError } from '@/lib/api'

const LIMIT_KEY = 'ai_requests_monthly'

/** The meter's own window for this moment, taken from the meter table rather than restated here. */
function windowAt(now: string) {
  const spec = METERS.find((meter) => meter.limitKey === LIMIT_KEY)
  if (!spec) throw new Error(`${LIMIT_KEY} has no meter; the limit table and the meters disagree`)
  return windowFor({ kind: spec.window, rollingDays: spec.rollingDays }, 'UTC', now)
}

/**
 * Refuse before the model is called when the month's requests are used up. Throws the plan refusal
 * the API returns (`403 plan.limit.exceeded`), so a route needs no plan code of its own.
 */
export function assertAIRequestAllowed(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  now: string = new Date().toISOString(),
): void {
  const window = windowAt(now)
  const stored = readMeter({ workspaceId, limitKey: LIMIT_KEY, windowStart: window.start })
  // An unmeasured meter reads zero for a refusal, because nothing has been served yet (rule 5 is
  // about what the screen says, not about the check).
  const check = checkHostedWrite({
    limitKey: LIMIT_KEY,
    entitlements: resolveWorkspaceEntitlements(now, { workspaceId }).set,
    usage: stored?.value ?? 0,
    pending: 1,
    ...(window.end ? { resetAt: window.end } : {}),
  })
  if (check.ok) return
  const refusal = check.refusal
  throw new ApiError(
    403,
    refusal.message,
    {
      code: refusal.code,
      limitKey: refusal.limitKey,
      usage: refusal.usage,
      limit: refusal.limit,
      action: refusal.action,
      ...(refusal.resetAt ? { resetAt: refusal.resetAt } : {}),
      // Where the owner reads the meter this refusal came from: the usage section on /billing.
      usagePath: '/billing#usage',
    },
    refusal.code,
  )
}

/** Count one served request. Only ever called after the model returned. */
export function countAIRequest(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  now: string = new Date().toISOString(),
): void {
  const window = windowAt(now)
  incrementMeter({
    workspaceId,
    limitKey: LIMIT_KEY,
    windowStart: window.start,
    windowEnd: window.end,
    unit: 'requests',
    by: 1,
  })
}

/**
 * Wrap a client so every call through it is checked first and counted after it returns. A stream is
 * counted once, and only if it yielded something: a stream that ended before its first chunk was
 * not served.
 */
export function meteredAIClient(client: AIClient): AIClient {
  const counted = async <T>(call: () => Promise<T>): Promise<T> => {
    assertAIRequestAllowed()
    const result = await call()
    countAIRequest()
    return result
  }
  const wrapped: AIClient = {
    generateJSON: <T>(opts: { schema: never; system?: string; prompt: string }) =>
      counted(() => client.generateJSON(opts as never) as Promise<T>),
    generateText: (opts) => counted(() => client.generateText(opts)),
  }
  const stream = client.streamChat
  if (stream) {
    wrapped.streamChat = async function* (opts) {
      assertAIRequestAllowed()
      let served = false
      for await (const chunk of stream.call(client, opts)) {
        served = true
        yield chunk
      }
      if (served) countAIRequest()
    }
  }
  return wrapped
}

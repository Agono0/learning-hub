/**
 * Maps the lane L7 domain errors (automations, webhooks, API keys, scopes) onto `ApiError`
 * so every route answers with the same `{ error, detail }` shape and a stable `code` in
 * `detail`. Anything else is rethrown for `withRoute` to log and hide (PAPI-005 rule 7).
 */
import { AdminExportError } from '@learning-hub/core/admin-export'
import { AutomationError } from '@learning-hub/core/automations'
import { ApiKeyError, ScopeError } from '@learning-hub/core/publicapi'
import { WebhookError } from '@learning-hub/core/webhooks'
import { InboundWebhookError } from '@learning-hub/core/webhooks/inbound'
import { ApiError } from '@/lib/api'

/** Codes that mean "the thing is not there" or "already so", the rest are bad input. */
const NOT_FOUND = new Set(['endpoint_missing', 'not_found', 'delivery_missing'])
const CONFLICT = new Set([
  'rule_limit',
  'endpoint_limit',
  'key_limit',
  'pin_limit',
  'payload_trimmed',
])

export function l7Guard<T>(fn: () => T): T {
  try {
    return fn()
  } catch (err) {
    if (
      err instanceof AutomationError ||
      err instanceof WebhookError ||
      err instanceof InboundWebhookError ||
      err instanceof ApiKeyError ||
      err instanceof ScopeError ||
      err instanceof AdminExportError
    ) {
      const status =
        err.code === 'not_owner'
          ? 403
          : err.code === 'expired'
            ? 410
            : NOT_FOUND.has(err.code)
              ? 404
              : CONFLICT.has(err.code)
                ? 409
                : 422
      const scope = err instanceof ScopeError ? err.scope : undefined
      throw new ApiError(status, err.message, { code: err.code, ...(scope ? { scope } : {}) })
    }
    throw err
  }
}

export const ID_RE = /^[A-Za-z0-9_-]{1,64}$/

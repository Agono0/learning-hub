/**
 * Social rate limits and new-account limits (spec SOC-503). Pure rules. Social actions are limited
 * per person per hour, an account less than 24 hours old has half the limit, and a refusal names
 * the limit, the window and the time it resets so nobody is left guessing. Limits never apply to
 * reading, to reviews or to study activity: a social limit cannot slow learning.
 */

export const SOCIAL_ACTIONS = ['question', 'answer', 'publish', 'join_request', 'report'] as const
export type SocialAction = (typeof SOCIAL_ACTIONS)[number]

/** Per hour, per person. */
export const HOURLY_LIMITS: Record<SocialAction, number> = {
  question: 20,
  answer: 40,
  publish: 10,
  join_request: 20,
  report: 10,
}

export const WINDOW_MS = 3_600_000
export const NEW_ACCOUNT_MS = 24 * 3_600_000
export const LINK_LIMIT = 3
export const LIFT_MS = 24 * 3_600_000

export type LimitError =
  | { code: 'limit_hit'; limit: number; windowMs: number; resetsAt: number }
  | { code: 'too_many_links'; count: number; limit: number }
  | { code: 'duplicate'; firstItem: string }
  | { code: 'lift_reason_required' }

/** A new account has half the limit until it has a day of history. */
export function limitFor(action: SocialAction, accountAgeMs: number): number {
  const base = HOURLY_LIMITS[action]
  return accountAgeMs < NEW_ACCOUNT_MS ? Math.max(1, Math.ceil(base / 2)) : base
}

/** The refusal names the limit, the window and the reset time. */
export function checkLimit(input: {
  action: SocialAction
  used: number
  accountAgeMs: number
  windowStart: number
}): { ok: true } | { ok: false; error: LimitError } {
  const limit = limitFor(input.action, input.accountAgeMs)
  if (input.used < limit) return { ok: true }
  return {
    ok: false,
    error: {
      code: 'limit_hit',
      limit,
      windowMs: WINDOW_MS,
      resetsAt: input.windowStart + WINDOW_MS,
    },
  }
}

/** More than three links in one body is refused with the count. */
export function countLinks(text: string): number {
  return (text.match(/https?:\/\/\S+/gi) ?? []).length
}

export function checkLinks(text: string): { ok: true } | { ok: false; error: LimitError } {
  const count = countLinks(text)
  if (count <= LINK_LIMIT) return { ok: true }
  return { ok: false, error: { code: 'too_many_links', count, limit: LINK_LIMIT } }
}

/** Repeated identical text is caught by a hash, and the refusal points at the first item. */
export function contentHash(text: string): string {
  const normalized = text.trim().replace(/\s+/g, ' ').toLowerCase()
  let h = 5381
  for (let i = 0; i < normalized.length; i++) {
    h = ((h << 5) + h + normalized.charCodeAt(i)) | 0
  }
  return (h >>> 0).toString(36)
}

export function checkDuplicate(
  text: string,
  seen: { hash: string; itemKey: string }[],
): { ok: true } | { ok: false; error: LimitError } {
  const hash = contentHash(text)
  const first = seen.find((s) => s.hash === hash)
  return first
    ? { ok: false, error: { code: 'duplicate', firstItem: first.itemKey } }
    : { ok: true }
}

/** A lift lasts 24 hours and needs a reason, which is recorded. */
export function liftUntil(now: number): number {
  return now + LIFT_MS
}

export function liftActive(until: number | null, now: number): boolean {
  return until !== null && until > now
}

export function validLiftReason(reason: string): boolean {
  return reason.trim().length > 0
}

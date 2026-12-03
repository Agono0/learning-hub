/**
 * Grant expiry notices (spec 09 COL-1171). A grant over a day warns a day and an hour ahead; a
 * shorter one warns ten minutes ahead. Nothing is sent once the grant has lapsed, and the warning
 * names who can extend, so the member knows where to ask rather than guessing.
 */
export const LONG_GRANT_MS = 24 * 60 * 60 * 1000
export const NOTICE_LEADS_LONG_MS = [24 * 60 * 60 * 1000, 60 * 60 * 1000] as const
export const NOTICE_LEAD_SHORT_MS = 10 * 60 * 1000

export interface ExpiryNotice {
  /** How long before the end the notice goes out. */
  leadMs: number
  /** When the notice goes out, in epoch ms. */
  atMs: number
  /** The person who can extend, for the text. */
  extendById: string
  /** True when the member has the page open, which shows the banner instead of a toast. */
  banner: boolean
}

/**
 * The notices a grant schedules. Empty for a permanent grant, and empty once the grant has lapsed:
 * a notice after the end would only confuse someone who already lost access.
 */
export function expiryNotices(
  grant: { expiresAtMs: number | null },
  nowMs: number,
  opts: { extendById: string },
): ExpiryNotice[] {
  // Held in a local, not read from the grant again below: a property read inside a closure is not narrowed by the
  // guards above, so `grant.expiresAtMs` there is `number | null` to the compiler and the arithmetic is a type error.
  // A permanent grant schedules nothing, which is what the first guard already answers.
  const expiresAtMs = grant.expiresAtMs
  if (expiresAtMs === null) return []
  if (expiresAtMs <= nowMs) return []
  const total = expiresAtMs - nowMs
  const leads = total > LONG_GRANT_MS ? NOTICE_LEADS_LONG_MS : [NOTICE_LEAD_SHORT_MS]
  return leads
    .filter((leadMs) => leadMs < total)
    .map((leadMs) => ({
      leadMs,
      atMs: expiresAtMs - leadMs,
      extendById: opts.extendById,
      banner: leadMs === NOTICE_LEAD_SHORT_MS,
    }))
}

/** The notices that are due now and have not gone out yet. */
export function dueNotices(
  notices: readonly ExpiryNotice[],
  nowMs: number,
  sentLeads: readonly number[] = [],
): ExpiryNotice[] {
  const sent = new Set(sentLeads)
  return notices.filter((notice) => notice.atMs <= nowMs && !sent.has(notice.leadMs))
}

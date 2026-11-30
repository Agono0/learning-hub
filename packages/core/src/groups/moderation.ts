/**
 * Reports, blocks and rate limits (spec SOC-501 to SOC-503). Pure rules. A report keeps the item
 * as it was at report time, the queue puts severe reasons first, and the reported person is never
 * told who reported. Blocking hides content both ways and is never announced. Limits are checked
 * on the server and never apply to reading, reviews or study activity.
 */

export const REPORT_REASONS = [
  'harassment',
  'hate',
  'sexual_content',
  'spam',
  'copyright',
  'impersonation',
  'minor_safety',
  'other',
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

/** Lower number is handled first. A minor safety report is never queued behind spam. */
const SEVERITY: Record<ReportReason, number> = {
  minor_safety: 0,
  sexual_content: 1,
  harassment: 2,
  hate: 2,
  impersonation: 3,
  copyright: 4,
  spam: 5,
  other: 6,
}

export type ReportResolution = 'actioned' | 'no_action' | 'duplicate' | 'unactionable'

export interface Report {
  id: string
  reporterId: string
  /** Stable key of the reported item. */
  itemKey: string
  reason: ReportReason
  /** The item text as it was at report time. */
  snapshot: string
  createdAt: number
  resolution: ReportResolution | null
  resolutionNote: string | null
}

export type ReportError = { code: 'bad_reason' } | { code: 'already_reported'; existingId: string }

/** One report per reporter per item; a second attempt returns the existing receipt. */
export function fileReport(
  input: { id: string; reporterId: string; itemKey: string; reason: string; currentText: string },
  existing: Report[],
  now: number,
): { ok: true; report: Report } | { ok: false; error: ReportError } {
  if (!(REPORT_REASONS as readonly string[]).includes(input.reason)) {
    return { ok: false, error: { code: 'bad_reason' } }
  }
  const dup = existing.find((r) => r.reporterId === input.reporterId && r.itemKey === input.itemKey)
  if (dup) return { ok: false, error: { code: 'already_reported', existingId: dup.id } }
  return {
    ok: true,
    report: {
      id: input.id,
      reporterId: input.reporterId,
      itemKey: input.itemKey,
      reason: input.reason as ReportReason,
      snapshot: input.currentText,
      createdAt: now,
      resolution: null,
      resolutionNote: null,
    },
  }
}

/** Open reports ordered by reason severity, then by age (oldest first). */
export function moderationQueue(reports: Report[]): Report[] {
  return reports
    .filter((r) => r.resolution === null)
    .sort((a, b) => SEVERITY[a.reason] - SEVERITY[b.reason] || a.createdAt - b.createdAt)
}

export type ResolveError = { code: 'reason_required' } | { code: 'already_resolved' }

/**
 * Resolves a report. Actioned needs a short reason. If the content is already gone the report
 * resolves as unactionable and says so, instead of claiming it was reviewed.
 */
export function resolveReport(
  report: Report,
  resolution: 'actioned' | 'no_action' | 'duplicate',
  note: string,
  contentExists: boolean,
): { ok: true; report: Report } | { ok: false; error: ResolveError } {
  if (report.resolution !== null) return { ok: false, error: { code: 'already_resolved' } }
  if (!contentExists) {
    return {
      ok: true,
      report: { ...report, resolution: 'unactionable', resolutionNote: 'The content is gone.' },
    }
  }
  if (resolution === 'actioned' && note.trim().length === 0) {
    return { ok: false, error: { code: 'reason_required' } }
  }
  return { ok: true, report: { ...report, resolution, resolutionNote: note.trim() || null } }
}

/** The reported person sees the action taken, never anything that identifies a reporter. */
export function reportedPersonView(report: Report): {
  reason: ReportReason
  resolution: ReportResolution | null
} {
  return { reason: report.reason, resolution: report.resolution }
}

// ── Blocks and mutes ─────────────────────────────────────────────────────────

export interface BlockEdge {
  blocker: string
  blocked: string
  /** When the block began, for the unblock rule. */
  since: number
}

/** A block is mutual in effect: neither side sees the other's content. */
export function isBlockedBetween(a: string, b: string, blocks: BlockEdge[]): boolean {
  return blocks.some(
    (e) => (e.blocker === a && e.blocked === b) || (e.blocker === b && e.blocked === a),
  )
}

export type Rendered<T> =
  { kind: 'content'; item: T } | { kind: 'placeholder' } | { kind: 'hidden' }

/**
 * Group chat keeps a placeholder for a blocked person's message so the conversation still reads.
 * A mute hides one person's messages for the muter only.
 */
export function renderForViewer<T extends { authorId: string; sentAt: number }>(
  item: T,
  viewer: string,
  blocks: BlockEdge[],
  muted: string[],
  surface: 'group_chat' | 'discovery',
): Rendered<T> {
  if (item.authorId === viewer) return { kind: 'content', item }
  if (isBlockedBetween(viewer, item.authorId, blocks)) {
    return surface === 'group_chat' ? { kind: 'placeholder' } : { kind: 'hidden' }
  }
  if (muted.includes(item.authorId)) return { kind: 'hidden' }
  return { kind: 'content', item }
}

/** Unblocking restores visibility from that moment and not for messages sent during the block. */
export function visibleAfterUnblock(
  message: { sentAt: number },
  blockStart: number,
  unblockedAt: number | null,
): boolean {
  if (unblockedAt === null) return message.sentAt < blockStart
  return message.sentAt < blockStart || message.sentAt >= unblockedAt
}

// ── Rate limits ──────────────────────────────────────────────────────────────

/** Proposals in SOC-503: limits per hour. */
export const HOURLY_LIMITS = {
  question: 20,
  answer: 40,
  library_publish: 10,
  join_request: 20,
  report: 10,
} as const
export type LimitedAction = keyof typeof HOURLY_LIMITS

export const NEW_ACCOUNT_MS = 24 * 3_600_000
export const MAX_LINKS_PER_BODY = 3
const HOUR = 3_600_000

export interface LimitDecision {
  allowed: boolean
  limit: number
  windowMs: number
  /** Time the oldest counted action leaves the window. */
  resetsAt?: number
  message?: string
}

/**
 * Checks one social action. An account under 24 hours old has half the limit. A moderator lift
 * removes the limit for that account. Reading, review and study are not limited actions.
 */
export function checkRateLimit(
  action: LimitedAction,
  recent: number[],
  now: number,
  account: { createdAt: number; liftedUntil?: number | null },
): LimitDecision {
  const full = HOURLY_LIMITS[action]
  const young = now - account.createdAt < NEW_ACCOUNT_MS
  const limit = young ? Math.floor(full / 2) : full
  if (account.liftedUntil != null && now < account.liftedUntil) {
    return { allowed: true, limit, windowMs: HOUR }
  }
  const inWindow = recent.filter((t) => now - t < HOUR).sort((a, b) => a - b)
  if (inWindow.length < limit) return { allowed: true, limit, windowMs: HOUR }
  const resetsAt = inWindow[0]! + HOUR
  return {
    allowed: false,
    limit,
    windowMs: HOUR,
    resetsAt,
    message: `You can do this ${limit} times per hour. It resets in ${Math.ceil((resetsAt - now) / 60_000)} minutes.`,
  }
}

/** Counts links in a body. More than three is refused with the count. */
export function countLinks(body: string): number {
  return (body.match(/https?:\/\/\S+/gi) ?? []).length
}

export function checkLinks(body: string): { ok: true } | { ok: false; count: number; max: number } {
  const count = countLinks(body)
  return count > MAX_LINKS_PER_BODY ? { ok: false, count, max: MAX_LINKS_PER_BODY } : { ok: true }
}

/** Normalizes text so the same text with different spacing or case hashes the same. */
export function normalizeForDuplicate(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Finds an earlier item with the same normalized text, for a duplicate refusal with a pointer. */
export function findDuplicate(
  text: string,
  earlier: { id: string; text: string }[],
): { id: string } | null {
  const key = normalizeForDuplicate(text)
  const hit = earlier.find((e) => normalizeForDuplicate(e.text) === key)
  return hit ? { id: hit.id } : null
}

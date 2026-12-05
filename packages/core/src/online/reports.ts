/**
 * Report reasons and the moderation queue (spec 07.03 MKT-202).
 *
 * A learner reports an item with one reason from a fixed list. One key counts once per item, five
 * independent reporters who had already engaged with the item hide it pending review, and a hidden
 * item stays installed for the people who already have it. Reports expire so they cannot pile up
 * against an item forever.
 */
export const REPORT_REASONS = [
  'broken_preview',
  'offensive',
  'impersonation',
  'stolen_design',
  'misleading',
  'other',
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

/** i18n keys, so the dialog never hard-codes a reason label. */
export const REPORT_REASON_LABEL_KEY: Readonly<Record<ReportReason, string>> = {
  broken_preview: 'marketplace.report.brokenPreview',
  offensive: 'marketplace.report.offensive',
  impersonation: 'marketplace.report.impersonation',
  stolen_design: 'marketplace.report.stolenDesign',
  misleading: 'marketplace.report.misleading',
  other: 'marketplace.report.other',
}

export const AUTO_HIDE_REPORTS = 5
export const REPORT_TTL_MS = 90 * 24 * 60 * 60 * 1000

export interface ItemReport {
  itemId: string
  reporterKey: string
  reason: ReportReason
  note?: string
  createdAt: number
  /** True when this key had installed or opened the item before reporting (rule 3). */
  engaged: boolean
}

export type ReportRefusal = 'duplicate' | 'unknown_reason' | 'note_required'

/** Rule 1: "other" needs a short note; the rest stand on their own. */
export function reportProblem(
  report: ItemReport,
  existing: readonly ItemReport[],
): ReportRefusal | null {
  if (!REPORT_REASONS.includes(report.reason)) return 'unknown_reason'
  if (report.reason === 'other' && !report.note?.trim()) return 'note_required'
  if (
    existing.some(
      (other) => other.itemId === report.itemId && other.reporterKey === report.reporterKey,
    )
  ) {
    return 'duplicate'
  }
  return null
}

/** Rule 3: five independent reporters who had each engaged with the item hide it. */
export function shouldAutoHide(reports: readonly ItemReport[]): boolean {
  const independent = new Set(
    reports.filter((report) => report.engaged).map((report) => report.reporterKey),
  )
  return independent.size >= AUTO_HIDE_REPORTS
}

export type ItemVisibility = 'listed' | 'hidden' | 'removed'

/** Rule 4: a hidden item stays usable for people who already installed it, and cannot be new. */
export function canInstall(visibility: ItemVisibility): boolean {
  return visibility === 'listed'
}

export function staysInstalled(visibility: ItemVisibility): boolean {
  return visibility !== 'removed'
}

export type QueueAction = 'hide' | 'restore' | 'remove'

export interface ModerationAction {
  itemId: string
  action: QueueAction
  reviewer: string
  note?: string
  createdAt: number
}

/** Rule 5: every review action carries the reviewer, the time and a note for the log. */
export function logAction(action: ModerationAction): ModerationAction {
  return { ...action, note: action.note?.trim() || undefined }
}

/** Rule 6: the author sees the action, never the reporter's identity. */
export interface AuthorNotice {
  itemId: string
  action: QueueAction
  reason: ReportReason | null
  createdAt: number
}

export function authorNotice(action: ModerationAction, reason: ReportReason | null): AuthorNotice {
  return { itemId: action.itemId, action: action.action, reason, createdAt: action.createdAt }
}

/** Rule 7: an untouched report stops counting after 90 days. */
export function activeReports(
  reports: readonly ItemReport[],
  now: number,
  ttlMs = REPORT_TTL_MS,
): ItemReport[] {
  return reports.filter((report) => now - report.createdAt <= ttlMs)
}

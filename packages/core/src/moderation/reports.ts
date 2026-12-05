/**
 * Reporting a group, a room or a person's conduct (spec SOC-2101 to SOC-2105). A report names one of
 * three subjects, carries ids of up to ten messages as evidence and never a copy of their text, and
 * the reporter's own account is the only free text. Filing returns a receipt that states what the
 * reporter will not be told, a report about a leader goes straight to moderation, and a count of
 * reports never suspends anyone by itself.
 */
export const SUBJECT_KINDS = ['group', 'room', 'person'] as const
export type SubjectKind = (typeof SUBJECT_KINDS)[number]

export const REPORT_CATEGORIES = [
  'harassment',
  'hate',
  'spam',
  'unsafe',
  'impersonation',
  'other',
] as const
export type ReportCategory = (typeof REPORT_CATEGORIES)[number]

export const REPORT_STATES = [
  'open',
  'needs_information',
  'closed_with_action',
  'closed_without_action',
] as const
export type ReportState = (typeof REPORT_STATES)[number]

export const MAX_ATTACHMENTS = 10
export const MAX_NOTE = 1000
export const MAX_OPEN_REPORTS = 5
export const KEEP_DAYS = 365

export type ReportError =
  | { code: 'bad_subject' }
  | { code: 'bad_category' }
  | { code: 'too_many_attachments'; max: number }
  | { code: 'note_too_long'; max: number }
  | { code: 'too_many_open'; openIds: string[] }
  | { code: 'not_found' }

export function validSubject(kind: string): kind is SubjectKind {
  return (SUBJECT_KINDS as readonly string[]).includes(kind)
}

export function validCategory(category: string): category is ReportCategory {
  return (REPORT_CATEGORIES as readonly string[]).includes(category)
}

/**
 * The checks a report passes before it is stored. Attachments are ids, so a report never holds a
 * copy of message text, and the reporter's note is the only free text.
 */
export function checkReport(input: {
  subjectKind: string
  subjectId: string
  category: string
  note?: string | null
  attachments?: string[]
}): { ok: true } | { ok: false; error: ReportError } {
  if (!validSubject(input.subjectKind) || !input.subjectId.trim()) {
    return { ok: false, error: { code: 'bad_subject' } }
  }
  if (!validCategory(input.category)) return { ok: false, error: { code: 'bad_category' } }
  const attachments = input.attachments ?? []
  if (attachments.length > MAX_ATTACHMENTS) {
    return { ok: false, error: { code: 'too_many_attachments', max: MAX_ATTACHMENTS } }
  }
  if ((input.note ?? '').length > MAX_NOTE) {
    return { ok: false, error: { code: 'note_too_long', max: MAX_NOTE } }
  }
  return { ok: true }
}

/** Five open reports is the cap, and a further one lists the open reports it would add to. */
export function openLimitRefusal(
  openIds: string[],
): { ok: true } | { ok: false; error: ReportError } {
  return openIds.length < MAX_OPEN_REPORTS
    ? { ok: true }
    : { ok: false, error: { code: 'too_many_open', openIds } }
}

/**
 * A report about a leader or an officer skips the group and goes to moderation, so nothing the
 * leader can reach decides it.
 */
export function routingFor(
  subjectRole: 'member' | 'officer' | 'leader' | null,
): 'moderation' | 'group' {
  return subjectRole === 'leader' || subjectRole === 'officer' ? 'moderation' : 'group'
}

/** A leader is not told a report exists; the reporter is told it went outside the group. */
export function subjectTold(): false {
  return false
}

export function reporterNotice(routing: 'moderation' | 'group'): 'went_outside' | 'filed' {
  return routing === 'moderation' ? 'went_outside' : 'filed'
}

/** The receipt states what the reporter will not be told, and carries no reported content. */
export function receiptText(input: { id: string; at: number }): string {
  return `Report ${input.id} filed at ${new Date(input.at).toISOString()}. You will not be told what action was taken about another person. Your report is not visible to the person you reported, and they are not told who filed it.`
}

/** A report that needs more information stays open until the reporter answers or the period passes. */
export function needsInformation(state: ReportState): boolean {
  return state === 'needs_information'
}

/** A count of reports about one subject surfaces a pattern and suspends nobody by itself. */
export function patternNotice(count: number): 'pattern' | null {
  return count >= 3 ? 'pattern' : null
}

export function autoSuspends(): false {
  return false
}

/** A group leader cannot read a report, even about their own group. */
export function mayReadReport(role: 'leader' | 'officer' | 'member' | 'moderator'): boolean {
  return role === 'moderator'
}

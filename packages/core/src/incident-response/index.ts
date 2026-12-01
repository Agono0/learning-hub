/**
 * Incidents, status lines, support reports, diagnostics bundles, post-incident
 * records, kill switches, restores and support access
 * (spec 22/04 REL-501 … REL-508).
 *
 * Pure decision logic over plain data. Numbers marked proposal in the spec are
 * proposals here too.
 */

const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

/* ---------------------------------------------------------------- REL-501 */

export type Severity = 'S1' | 'S2' | 'S3' | 'S4'
export type PageMode = 'immediately' | 'waking-hours' | 'ticket-only'

export const SEVERITY_LADDER: Readonly<
  Record<Severity, { readonly meaning: string; readonly page: PageMode }>
> = {
  S1: { meaning: 'data loss or total outage', page: 'immediately' },
  S2: { meaning: 'a core flow broken for many users', page: 'waking-hours' },
  S3: { meaning: 'a flow degraded or broken for few users', page: 'ticket-only' },
  S4: { meaning: 'cosmetic or single user', page: 'ticket-only' },
}

export const MAX_PAGE_REPEATS = 3

export interface IncidentInput {
  readonly affectedUsers: number
  readonly dataLoss?: boolean
  readonly totalOutage?: boolean
  readonly coreFlowBroken?: boolean
  readonly securityOrPrivacy?: boolean
  readonly degraded?: boolean
}

/** A starting severity; the responder may change it with a note. */
export function suggestSeverity(input: IncidentInput): Severity {
  if (input.securityOrPrivacy || input.dataLoss || input.totalOutage) return 'S1'
  if (input.coreFlowBroken) return input.affectedUsers > 1 ? 'S2' : 'S3'
  if (input.degraded) return input.affectedUsers > 1 ? 'S3' : 'S4'
  return 'S4'
}

export interface Incident {
  readonly id: string
  readonly severity: Severity
  readonly responder: string
  readonly events: readonly { readonly at: number; readonly text: string }[]
  readonly handovers: readonly { readonly at: number; readonly from: string; readonly to: string }[]
  readonly severityChanges: readonly {
    readonly at: number
    readonly from: Severity
    readonly to: Severity
    readonly note: string
  }[]
}

export function changeSeverity(
  incident: Incident,
  to: Severity,
  note: string,
  at: number,
): Incident {
  if (!note.trim()) throw new Error('A severity change needs a note saying why.')
  if (to === incident.severity) return incident
  return {
    ...incident,
    severity: to,
    severityChanges: [
      ...incident.severityChanges,
      { at, from: incident.severity, to, note: note.trim() },
    ],
  }
}

export function handOver(incident: Incident, to: string, at: number): Incident {
  if (!to.trim()) throw new Error('A handover names the next responder.')
  return {
    ...incident,
    responder: to,
    handovers: [...incident.handovers, { at, from: incident.responder, to }],
  }
}

export interface PageDecision {
  readonly send: boolean
  readonly escalate: boolean
  readonly reason: string
}

export function decidePage(args: {
  readonly severity: Severity
  readonly incidentId: string
  readonly openIncidentIds: readonly string[]
  readonly pagesSent: number
  readonly wakingHours: boolean
}): PageDecision {
  const mode = SEVERITY_LADDER[args.severity].page
  if (mode === 'ticket-only') return { send: false, escalate: false, reason: 'ticket only' }
  if (
    args.pagesSent > 0 &&
    args.openIncidentIds.includes(args.incidentId) &&
    args.pagesSent < MAX_PAGE_REPEATS
  ) {
    return { send: true, escalate: false, reason: 'repeat page' }
  }
  if (args.pagesSent >= MAX_PAGE_REPEATS)
    return { send: false, escalate: true, reason: 'unanswered, escalate' }
  if (mode === 'waking-hours' && !args.wakingHours)
    return { send: false, escalate: false, reason: 'held until waking hours' }
  return { send: true, escalate: false, reason: 'first page' }
}

/** A page for an incident that is already open and already paged is suppressed by id. */
export function suppressPage(
  openIncidentIds: readonly string[],
  incidentId: string,
  alreadyPaged: boolean,
): boolean {
  return alreadyPaged && openIncidentIds.includes(incidentId)
}

/* ---------------------------------------------------------------- REL-502 */

export interface StatusLine {
  readonly writtenAt: number
  readonly known: string
  readonly doing: string
  readonly nextUpdateAt: number
  readonly features: readonly string[]
  readonly textByLocale: Readonly<Record<string, string>>
}

const HOST_LIKE = /\b[a-z0-9-]+\.(internal|local|corp|lan)\b|\b\d{1,3}(\.\d{1,3}){3}\b/i
const EMAIL_LIKE = /[^\s@]+@[^\s@]+\.[^\s@]+/

export function reviewStatusLine(line: StatusLine): string[] {
  const problems: string[] = []
  if (!line.known.trim()) problems.push('Say what is known.')
  if (!line.doing.trim()) problems.push('Say what is being done.')
  if (line.nextUpdateAt <= line.writtenAt)
    problems.push('Give a next update time after the line was written.')
  if (line.features.length === 0) problems.push('List the affected features.')
  const text = [line.known, line.doing, ...Object.values(line.textByLocale)].join(' ')
  if (EMAIL_LIKE.test(text)) problems.push('No email addresses in a status line.')
  if (HOST_LIKE.test(text)) problems.push('No internal host names or addresses in a status line.')
  return problems
}

/** Text for one feature and locale, falling back to English with the language shown. */
export function statusFor(
  line: StatusLine | null,
  feature: string,
  locale: string,
): { text: string; locale: string; fellBack: boolean } | null {
  if (!line || !line.features.includes(feature)) return null
  const own = line.textByLocale[locale]
  if (own) return { text: own, locale, fellBack: false }
  const en = line.textByLocale.en
  return en ? { text: en, locale: 'en', fellBack: true } : null
}

export const RESOLVED_VISIBLE_HOURS = 24

export function resolvedLineVisible(resolvedAt: number, now: number): boolean {
  return now - resolvedAt < RESOLVED_VISIBLE_HOURS * HOUR_MS
}

/* ---------------------------------------------------------------- REL-503 */

export const REPORT_TEXT_CAP = 2000
export const REPORT_RATE_LIMIT = { perHour: 5 } as const

export interface SupportReportInput {
  readonly happened: string
  readonly expected: string
  readonly email?: string
}

export function validateReport(input: SupportReportInput): string[] {
  const problems: string[] = []
  if (!input.happened.trim()) problems.push('Say what happened.')
  if (!input.expected.trim()) problems.push('Say what you expected.')
  if (input.happened.length > REPORT_TEXT_CAP)
    problems.push(`What happened is over ${REPORT_TEXT_CAP} characters.`)
  if (input.expected.length > REPORT_TEXT_CAP)
    problems.push(`What you expected is over ${REPORT_TEXT_CAP} characters.`)
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))
    problems.push('That email address does not look right.')
  return problems
}

export function reportRateLimited(
  submittedAt: readonly number[],
  now: number,
): { limited: boolean; message: string | null } {
  const recent = submittedAt.filter((at) => now - at < HOUR_MS).length
  return recent >= REPORT_RATE_LIMIT.perHour
    ? {
        limited: true,
        message: `You can send ${REPORT_RATE_LIMIT.perHour} reports an hour. Try again later.`,
      }
    : { limited: false, message: null }
}

export function caseReference(sequence: number): string {
  return `SUP-${String(sequence).padStart(6, '0')}`
}

/* ---------------------------------------------------------------- REL-504 */

export const BUNDLE_FIELDS = [
  'appVersion',
  'channel',
  'platform',
  'platformVersion',
  'locale',
  'timeZone',
  'errorEvents',
  'route',
  'rowCounts',
  'doctor',
] as const
export type BundleField = (typeof BUNDLE_FIELDS)[number]

export const BUNDLE_MAX_BYTES = 64 * 1024
export const BUNDLE_MAX_ERROR_EVENTS = 20
export const BUNDLE_DEDUPE_MS = 60_000

export interface ErrorEvent {
  readonly code: string
  readonly at: number
}

export interface DiagnosticsBundle {
  readonly appVersion: string
  readonly channel: string
  readonly platform: string
  readonly platformVersion: string
  readonly locale: string
  readonly timeZone: string
  readonly errorEvents: readonly ErrorEvent[]
  readonly route: string
  readonly rowCounts: Readonly<Record<string, number>>
  readonly doctor: Readonly<Record<string, 'ok' | 'warn' | 'fail'>>
}

function size(bundle: DiagnosticsBundle): number {
  return new TextEncoder().encode(JSON.stringify(bundle)).length
}

/** Keep the newest 20 error events; drop the oldest until it fits the cap. */
export function buildBundle(input: DiagnosticsBundle): DiagnosticsBundle {
  const picked: DiagnosticsBundle = {} as DiagnosticsBundle
  for (const field of BUNDLE_FIELDS)
    (picked as unknown as Record<string, unknown>)[field] = (
      input as unknown as Record<string, unknown>
    )[field]
  let events = [...picked.errorEvents].sort((a, b) => b.at - a.at).slice(0, BUNDLE_MAX_ERROR_EVENTS)
  let out: DiagnosticsBundle = { ...picked, errorEvents: events }
  while (size(out) > BUNDLE_MAX_BYTES && events.length > 0) {
    events = events.slice(0, -1)
    out = { ...out, errorEvents: events }
  }
  return out
}

/** Keys outside the declared list, so an added field is caught. */
export function unexpectedBundleKeys(bundle: object): string[] {
  const allowed = new Set<string>(BUNDLE_FIELDS)
  return Object.keys(bundle).filter((key) => !allowed.has(key))
}

/** A readable rendering, not raw JSON. */
export function renderBundle(bundle: DiagnosticsBundle): string {
  const counts = Object.entries(bundle.rowCounts).map(([k, v]) => `  ${k}: ${v}`)
  const doctor = Object.entries(bundle.doctor).map(([k, v]) => `  ${k}: ${v}`)
  const errors = bundle.errorEvents.map((e) => `  ${e.code} at ${new Date(e.at).toISOString()}`)
  return [
    `App version: ${bundle.appVersion} (${bundle.channel})`,
    `Platform: ${bundle.platform} ${bundle.platformVersion}`,
    `Locale: ${bundle.locale}, time zone ${bundle.timeZone}`,
    `Route: ${bundle.route}`,
    'Row counts:',
    ...counts,
    'Doctor checks:',
    ...doctor,
    'Recent errors:',
    ...(errors.length ? errors : ['  none']),
  ].join('\n')
}

/** True when an upload repeats the previous one inside the dedupe window. */
export function bundleUploadDeduped(lastUploadAt: number | null, now: number): boolean {
  return lastUploadAt !== null && now - lastUploadAt < BUNDLE_DEDUPE_MS
}

/* ---------------------------------------------------------------- REL-505 */

export const POST_INCIDENT_DUE_DAYS = 5

export interface PostIncidentRecord {
  readonly usersSaw: string
  readonly timeline: readonly { readonly at: number; readonly text: string }[]
  readonly cause: {
    readonly established: boolean
    readonly text: string
    readonly wouldSettle?: string
  }
  readonly changes: readonly {
    readonly what: string
    readonly owner: string
    readonly due: number
    readonly done: boolean
  }[]
  readonly runbook: string | 'none-existed'
}

export function reviewPostIncident(record: PostIncidentRecord): string[] {
  const problems: string[] = []
  if (!record.usersSaw.trim()) problems.push('Say what users saw.')
  if (record.timeline.length === 0) problems.push('Add the timeline.')
  if (!record.cause.established && !record.cause.wouldSettle?.trim()) {
    problems.push('An unknown cause says what would settle it.')
  }
  for (const change of record.changes) {
    if (!change.owner.trim()) problems.push(`Change "${change.what}" has no owner.`)
  }
  if (!record.runbook.trim()) problems.push('Link the runbook, or say none existed.')
  return problems
}

/** Timeline built from the incident's own events, in recorded order. */
export function timelineFrom(
  incident: Pick<Incident, 'events'>,
): readonly { at: number; text: string }[] {
  return [...incident.events].sort((a, b) => a.at - b.at)
}

export function postIncidentDue(closedOrDeclaredAt: number): number {
  return closedOrDeclaredAt + POST_INCIDENT_DUE_DAYS * DAY_MS
}

/** An incident stays open until its record is filed. */
export function canCloseIncident(recordFiled: boolean): boolean {
  return recordFiled
}

/* ---------------------------------------------------------------- REL-506 */

export const FLAG_REMOVAL_DAYS = 30

export interface KillFlag {
  readonly name: string
  readonly defaultOn: boolean
  readonly onForEveryoneSince: number | null
}

export interface FlagChange {
  readonly flag: string
  readonly actor: string
  readonly at: number
  readonly on: boolean
  readonly incidentId?: string
  readonly reason?: string
}

export function validateFlagChange(change: FlagChange): string[] {
  const problems: string[] = []
  if (!change.actor.trim()) problems.push('A flag change names the actor.')
  if (!change.incidentId && !change.reason?.trim())
    problems.push('A flag change needs an incident or a reason.')
  return problems
}

export function flagsDueForRemoval(flags: readonly KillFlag[], now: number): string[] {
  return flags
    .filter(
      (flag) =>
        flag.onForEveryoneSince !== null &&
        now - flag.onForEveryoneSince >= FLAG_REMOVAL_DAYS * DAY_MS,
    )
    .map((flag) => flag.name)
}

/** Closing an incident never turns a feature back on. */
export function flagAfterIncidentClose(current: boolean): boolean {
  return current
}

/* ---------------------------------------------------------------- REL-507 */

export interface RestoreCheck {
  readonly backupPointAt: number | null
  readonly windowDays: number
  readonly itemCreatedAt: number
  readonly now: number
}

export function restoreAnswer(check: RestoreCheck): { possible: boolean; message: string } {
  if (check.backupPointAt === null) {
    return {
      possible: false,
      message: 'No backup was found to check, so nothing can be restored. Nothing is recoverable.',
    }
  }
  const oldestKept = check.now - check.windowDays * DAY_MS
  const lastBackup = check.backupPointAt
  if (check.itemCreatedAt > lastBackup) {
    return {
      possible: false,
      message: `We checked the backups from the last ${check.windowDays} days. This item was created after the newest backup, so it is not recoverable.`,
    }
  }
  if (lastBackup < oldestKept) {
    return {
      possible: false,
      message: `The newest backup is older than the ${check.windowDays} day window we keep. It is not recoverable.`,
    }
  }
  return {
    possible: true,
    message: `We checked the backups from the last ${check.windowDays} days. This item can be restored.`,
  }
}

export const RESTORED_MARKER = 'restored' as const

/** Restore adds missing items with a marker and never overwrites later work. */
export function planRestore<T extends { id: string }>(
  backupItems: readonly T[],
  currentIds: ReadonlySet<string>,
): { toAdd: (T & { marker: typeof RESTORED_MARKER })[]; kept: number } {
  const toAdd = backupItems
    .filter((item) => !currentIds.has(item.id))
    .map((item) => ({ ...item, marker: RESTORED_MARKER }))
  return { toAdd, kept: backupItems.length - toAdd.length }
}

/* ---------------------------------------------------------------- REL-508 */

export const SUPPORT_GRANT_MAX_HOURS = 72
export const AUDIT_KEEP_DAYS = 365

export interface SupportGrant {
  readonly id: string
  readonly userId: string
  readonly purpose: string
  readonly grantedBy: string
  readonly grantedAt: number
  readonly expiresAt: number
  readonly revokedAt: number | null
}

export function createGrant(args: {
  readonly id: string
  readonly userId: string
  readonly purpose: string
  readonly actor: string
  readonly at: number
  readonly hours: number
}): SupportGrant {
  if (args.actor !== args.userId) throw new Error('Only the user can create a support grant.')
  if (!args.purpose.trim()) throw new Error('A grant names a purpose.')
  if (args.hours <= 0 || args.hours > SUPPORT_GRANT_MAX_HOURS) {
    throw new Error(`A grant lasts between 1 and ${SUPPORT_GRANT_MAX_HOURS} hours.`)
  }
  return {
    id: args.id,
    userId: args.userId,
    purpose: args.purpose.trim(),
    grantedBy: args.actor,
    grantedAt: args.at,
    expiresAt: args.at + args.hours * HOUR_MS,
    revokedAt: null,
  }
}

export function grantActive(grant: SupportGrant, now: number): boolean {
  return grant.revokedAt === null && now < grant.expiresAt
}

export type SupportView = 'account-facts' | 'progress-facts' | 'study-content'

/** What support may see, with or without a grant. Study content is never shown. */
export function supportMayView(
  view: SupportView,
  grant: SupportGrant | null,
  now: number,
  attachedByUserToCardReport = false,
): boolean {
  if (view === 'account-facts') return true
  if (view === 'progress-facts') return grant !== null && grantActive(grant, now)
  return attachedByUserToCardReport
}

export function extendGrant(): never {
  throw new Error('Support cannot extend a grant. The user creates a new one.')
}

export interface AuditLine {
  readonly actor: string
  readonly grantId: string
  readonly record: string
  readonly at: number
}

export function auditExpired(line: AuditLine, now: number): boolean {
  return now - line.at > AUDIT_KEEP_DAYS * DAY_MS
}

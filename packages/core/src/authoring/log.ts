/**
 * The course change log (spec 21 LMS-167). Pure logic: no I/O, no clock.
 *
 * Every authoring change leaves one row naming the course, the version it belongs to, the actor,
 * the action and what the action touched. Rows are append-only, so a correction is a new row. The
 * log groups by version so a reader can see what a publish contained, exports as CSV with the same
 * fields, and is readable by the course team only.
 */

export const AUTHORING_ACTIONS = [
  'created',
  'updated',
  'deleted',
  'published',
  /** One item inside the version a publish put live (rule 8). */
  'published_item',
  'retired',
  'unretired',
  'prerequisite_linked',
] as const
export type AuthoringAction = (typeof AUTHORING_ACTIONS)[number]

export type AuthoringTargetKind = 'course' | 'unit' | 'lesson' | 'exam' | 'bank' | 'deck'

export interface AuthoringLogRow {
  id: number
  courseId: number
  /** The version the change belongs to; null for a change outside a version. */
  version: string | null
  actorId: string
  action: AuthoringAction
  targetKind: AuthoringTargetKind | null
  targetId: string | null
  /** ISO timestamp, written once and never changed. */
  at: string
}

export interface AuthoringLogLine {
  /** Message key the log table renders; the row's own words live in the params. */
  key: string
  params: Record<string, string>
}

/** One line per row: what changed, by whom, when, and against what. */
export function authoringLogLine(row: AuthoringLogRow): AuthoringLogLine {
  return {
    key: `l9.log.action.${row.action}`,
    params: {
      actor: row.actorId,
      at: row.at,
      target: row.targetKind ? `${row.targetKind}:${row.targetId ?? ''}` : '',
      version: row.version ?? '',
    },
  }
}

export interface AuthoringLogGroup {
  version: string | null
  rows: AuthoringLogRow[]
}

/**
 * Rule 3: the log groups by version so a reader can see what a publish contained. Groups come
 * newest version first, and inside a group the newest change first.
 */
export function groupAuthoringLog(rows: AuthoringLogRow[]): AuthoringLogGroup[] {
  const byVersion = new Map<string | null, AuthoringLogRow[]>()
  for (const row of rows) {
    const list = byVersion.get(row.version) ?? []
    list.push(row)
    byVersion.set(row.version, list)
  }
  const groups: AuthoringLogGroup[] = []
  for (const [version, list] of byVersion) {
    groups.push({
      version,
      rows: [...list].sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id),
    })
  }
  return groups.sort((a, b) => {
    if (a.version === b.version) return 0
    if (a.version === null) return 1
    if (b.version === null) return -1
    return b.version.localeCompare(a.version)
  })
}

/** Rule 6: the log exports as CSV with the same fields the table shows. */
export function authoringLogCsv(rows: AuthoringLogRow[]): string {
  const header = 'id,courseId,version,actorId,action,targetKind,targetId,at'
  const cell = (value: string | number | null): string => {
    const text = value === null ? '' : String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const lines = rows.map((r) =>
    [r.id, r.courseId, r.version, r.actorId, r.action, r.targetKind, r.targetId, r.at]
      .map(cell)
      .join(','),
  )
  return [header, ...lines].join('\n')
}

export type CourseTeamRole = 'owner' | 'author' | 'reviewer' | 'other'

/** Rule 4: readable by the owner, an author and a reviewer on that course, and nobody else. */
export function canReadAuthoringLog(role: CourseTeamRole): boolean {
  return role === 'owner' || role === 'author' || role === 'reviewer'
}

/** Rule 2: rows are append-only; a correction is a new row, never an edit. */
export const AUTHORING_LOG_IS_APPEND_ONLY = {
  editable: false,
  deletable: false,
  correction: 'new_row',
} as const

/**
 * Rule 8: a publish names the items it put live, so a reader sees what the version contained and
 * not only that the course went live. The items are the ones the log recorded since the previous
 * publish, in the order they were recorded and each named once: an item edited twice between two
 * publishes is one line in the publish, not two.
 */
export function itemsSinceLastPublish(
  rows: AuthoringLogRow[],
): { kind: AuthoringTargetKind; id: string }[] {
  let lastPublish = -1
  for (let i = 0; i < rows.length; i++) if (rows[i]!.action === 'published') lastPublish = i
  const items: { kind: AuthoringTargetKind; id: string }[] = []
  const seen = new Set<string>()
  for (const row of rows.slice(lastPublish + 1)) {
    if (row.targetKind === null || row.targetKind === 'course') continue
    if (row.targetId === null) continue
    if (row.action !== 'created' && row.action !== 'updated' && row.action !== 'deleted') continue
    const key = `${row.targetKind}:${row.targetId}`
    if (seen.has(key)) continue
    seen.add(key)
    items.push({ kind: row.targetKind, id: row.targetId })
  }
  return items
}

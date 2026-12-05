/**
 * Audit rows for acting on someone else's behalf (spec 11.39, PRM-433).
 *
 * Every action taken under a delegation records both people: the actor who did it and the person
 * it was done for. Rows are frozen once written. The rules this module holds:
 *
 * - A row carries actorId, onBehalfOfId (null when the actor acted as themselves) and delegationId.
 * - Filtering by either person, or by delegation, finds the row.
 * - An export keeps both people on every row. Nothing is dropped to make the export shorter.
 */

export interface AuditRow {
  readonly id: string
  readonly workspaceId: string
  readonly action: string
  readonly actorId: string
  readonly onBehalfOfId: string | null
  readonly delegationId: string | null
  readonly at: number
}

/** The label shown next to a row that was done on someone's behalf, in both languages. */
export const ON_BEHALF_LABEL = { en: 'on behalf of', ar: 'بالنيابة عن' } as const

export function auditRow(input: Omit<AuditRow, 'id'> & { readonly id: string }): Readonly<AuditRow> {
  return Object.freeze({
    id: input.id,
    workspaceId: input.workspaceId,
    action: input.action,
    actorId: input.actorId,
    onBehalfOfId: input.onBehalfOfId,
    delegationId: input.delegationId,
    at: input.at,
  })
}

/** Rows where the person is either the actor or the one acted for (PRM-433 rule 2). */
export function filterByPerson(rows: readonly AuditRow[], personId: string): AuditRow[] {
  return rows.filter((row) => row.actorId === personId || row.onBehalfOfId === personId)
}

/** Rows for one delegation. */
export function filterByDelegation(rows: readonly AuditRow[], delegationId: string): AuditRow[] {
  return rows.filter((row) => row.delegationId === delegationId)
}

export interface AuditExportLine {
  readonly at: number
  readonly action: string
  readonly actorId: string
  readonly onBehalfOfId: string | null
  readonly delegationId: string | null
}

/** The export keeps both people on every row (PRM-433 rule 3). */
export function auditExport(rows: readonly AuditRow[]): AuditExportLine[] {
  return rows.map((row) => ({
    at: row.at,
    action: row.action,
    actorId: row.actorId,
    onBehalfOfId: row.onBehalfOfId,
    delegationId: row.delegationId,
  }))
}

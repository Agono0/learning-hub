/**
 * A workspace's storage breakdown (SBD-001 and SBD-002, spec 15.52).
 *
 * Where the weight is. A closed set of kinds that sums to the metered total, and a
 * bounded list of the largest items identified by kind, size, owning area and age,
 * never by content.
 *
 * The rules this module holds:
 *
 * - The kinds are a closed, stated list and every byte lands in exactly one, with
 *   no remainder bucket (SBD-001 rule 1).
 * - The total and the limit are the numbers the metering enforces, and the view
 *   says when it was computed (rules 2 and 5).
 * - Export archives and backups are their own kinds, labelled with their deletion
 *   dates and retention, so storage that is already leaving never reads as a
 *   problem to solve (rules 3 and 4).
 * - The largest-items list is bounded, identified by kind, size, owning area and
 *   age, carries no preview, hides vault content inside its kind total, and offers
 *   no delete action (SBD-002 rules 1 to 4).
 */

export const STORAGE_KINDS = [
  'pages',
  'images',
  'audio',
  'files',
  'backups',
  'export_archives',
] as const
export type StorageKind = (typeof STORAGE_KINDS)[number]

export const STORAGE_FRESHNESS_NOTE =
  'Storage moves slowly. These figures were computed at the time shown.'

export const LARGEST_ITEMS_BOUND = 20

export interface KindTotal {
  kind: StorageKind
  bytes: number
  /** SBD-001 rules 3 and 4: the dates a leaving kind carries. */
  deletionDates?: string[]
  retentionNote?: string
}

export interface BreakdownRow {
  kind: StorageKind
  bytes: number
  label: string
  note: string
}

/** SBD-001: the breakdown, checked against the metered total so the two can never disagree. */
export function storageBreakdown(input: {
  totals: readonly KindTotal[]
  meteredTotalBytes: number
  computedAt: string
}): {
  rows: BreakdownRow[]
  sumBytes: number
  matchesMetered: boolean
  computedNote: string
  remainderBytes: number
} {
  const seen = new Set<StorageKind>()
  const rows: BreakdownRow[] = []
  for (const total of input.totals) {
    if (!STORAGE_KINDS.includes(total.kind)) continue
    seen.add(total.kind)
    const notes: string[] = []
    if (total.kind === 'export_archives' && total.deletionDates && total.deletionDates.length > 0) {
      notes.push(`leaves on ${total.deletionDates.join(', ')}`)
    }
    if (total.kind === 'backups' && total.retentionNote) notes.push(total.retentionNote)
    rows.push({
      kind: total.kind,
      bytes: total.bytes,
      label: kindLabel(total.kind),
      note: notes.join('; '),
    })
  }
  const sumBytes = rows.reduce((sum, r) => sum + r.bytes, 0)
  return {
    rows,
    sumBytes,
    matchesMetered: sumBytes === input.meteredTotalBytes,
    computedNote: `${STORAGE_FRESHNESS_NOTE} Computed at ${input.computedAt}.`,
    remainderBytes: input.meteredTotalBytes - sumBytes,
  }
}

function kindLabel(kind: StorageKind): string {
  switch (kind) {
    case 'pages':
      return 'Pages and content'
    case 'images':
      return 'Images'
    case 'audio':
      return 'Audio'
    case 'files':
      return 'Files'
    case 'backups':
      return 'Backups'
    case 'export_archives':
      return 'Export archives awaiting deletion'
  }
}

export interface StoredItem {
  id: string
  kind: StorageKind
  bytes: number
  owningArea: string
  ageDays: number
  /** Private vault content never appears as an item, only inside its kind total. */
  vault: boolean
}

export interface LargestItemRow {
  kind: StorageKind
  bytes: number
  owningArea: string
  ageDays: number
  action: string
}

/** SBD-002: bounded, identified without previews, vault hidden, and no delete shortcut. */
export function largestItems(
  items: readonly StoredItem[],
  bound: number = LARGEST_ITEMS_BOUND,
): {
  rows: LargestItemRow[]
  bound: number
  total: number
  hiddenVaultItems: number
  hasDeleteAction: false
} {
  const visible = items.filter((i) => !i.vault)
  const sorted = [...visible].sort((a, b) => (a.bytes === b.bytes ? 0 : a.bytes < b.bytes ? 1 : -1))
  const rows = sorted.slice(0, bound).map((i) => ({
    kind: i.kind,
    bytes: i.bytes,
    owningArea: i.owningArea,
    ageDays: i.ageDays,
    action: `open ${i.owningArea}`,
  }))
  return {
    rows,
    bound,
    total: visible.length,
    hiddenVaultItems: items.length - visible.length,
    hasDeleteAction: false,
  }
}

/** SBD-003 rule 4: member data requests live in their own lane, not here. */
export const STORAGE_MEMBER_DATA_NOTE =
  'Deleting another member content is not a storage action. Member data requests have their own path.'

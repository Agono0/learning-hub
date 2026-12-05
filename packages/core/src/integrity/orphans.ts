/**
 * Orphan rows: what points at nothing (spec 22.9, REL-1001).
 *
 * The check covers relations the schema enforces and the soft ones it does not, and the two lists are
 * separate and both stated (rule 1). A finding is a kind, a count and up to five sample ids, never
 * content (rule 2). A non-zero count on an enforced relation is an S2, because a foreign key that is
 * not enforced is a schema problem; a soft relation is a ticket (rules 3 and 4). The check is read
 * only and bounded, and repair is a separate manual step (rule 5, REL-1004). A relation that exists in
 * the schema but in neither list is reported, so the lists cannot drift (rule 8).
 */

export interface Relation {
  readonly child: string
  readonly column: string
  readonly parent: string
}

/** Rule 1: relations the database enforces. */
export const ENFORCED_RELATIONS: readonly Relation[] = [
  { child: 'units', column: 'course_id', parent: 'courses' },
  { child: 'lessons', column: 'unit_id', parent: 'units' },
  { child: 'course_exam_attempts', column: 'course_id', parent: 'courses' },
  { child: 'certificates', column: 'course_id', parent: 'courses' },
  { child: 'course_project_stages', column: 'course_id', parent: 'courses' },
  { child: 'exam_dates', column: 'course_id', parent: 'courses' },
]

/** Rule 1: relations the app relies on without a foreign key. */
export const SOFT_RELATIONS: readonly Relation[] = [
  { child: 'cards', column: 'deck_id', parent: 'decks' },
  { child: 'review_log', column: 'card_id', parent: 'cards' },
  { child: 'guild_members', column: 'guild_id', parent: 'guilds' },
]

export const ORPHAN_SAMPLE_SIZE = 5

export interface OrphanCheckInput {
  readonly relation: Relation
  readonly count: number
  readonly sampleIds: readonly string[]
  /** The read limit the check reached, so a large table is not scanned on the live database. */
  readonly readLimit: number
}

export interface OrphanFinding {
  readonly kind: 'orphan'
  readonly relation: string
  readonly count: number
  readonly sampleIds: readonly string[]
  readonly severity: 'S2' | 'ticket'
  readonly enforced: boolean
  readonly reachedLimit: boolean
}

function relationKey(relation: Relation): string {
  return `${relation.child}.${relation.column}->${relation.parent}`
}

export function checkRelation(input: OrphanCheckInput): OrphanFinding | null {
  if (input.count <= 0) return null
  const key = relationKey(input.relation)
  const enforced = ENFORCED_RELATIONS.some((relation) => relationKey(relation) === key)
  return {
    kind: 'orphan',
    relation: `${input.relation.child}.${input.relation.column} -> ${input.relation.parent}`,
    count: input.count,
    sampleIds: input.sampleIds.slice(0, ORPHAN_SAMPLE_SIZE),
    severity: enforced ? 'S2' : 'ticket',
    enforced,
    reachedLimit: input.count >= input.readLimit,
  }
}

export interface OrphanReport {
  readonly findings: readonly OrphanFinding[]
  readonly s2: readonly string[]
  readonly tickets: readonly string[]
}

export function orphanReport(findings: readonly OrphanFinding[]): OrphanReport {
  return {
    findings,
    s2: findings.filter((finding) => finding.severity === 'S2').map((f) => f.relation),
    tickets: findings.filter((finding) => finding.severity === 'ticket').map((f) => f.relation),
  }
}

/** Rule 8: a foreign key in the schema that is on neither list is a gap, not a detail. */
export function unlistedRelations(
  schemaRelations: readonly Relation[],
  enforced: readonly Relation[] = ENFORCED_RELATIONS,
  soft: readonly Relation[] = SOFT_RELATIONS,
): readonly string[] {
  const listed = new Set([...enforced, ...soft].map(relationKey))
  return schemaRelations.map(relationKey).filter((key) => !listed.has(key))
}

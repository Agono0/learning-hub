/**
 * The glossary's storage (spec 18.57, TXM-001 to TXM-008). Every rule lives in
 * `@learning-hub/core/terms`; this file reads the workspace's terms, hands them to those rules and
 * writes back what changed, so a second add of the same spelling is still one term and deleting a
 * term still drops the links that pointed at it.
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  addTerm,
  deleteTerm,
  editTerm,
  linkTerms,
  searchTerms,
  unlinkTerms,
  type AddResult,
  type LinkResult,
  type Term,
  type TermFilter,
  type TermInput,
} from '@learning-hub/core/terms/index'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld } from './scope-guard'
import { cards, decks, terms } from '../schema'
import { withTransaction } from '../transaction'

const toTerm = (row: typeof terms.$inferSelect): Term => ({
  id: row.id,
  term: row.term,
  definition: row.definition,
  documentId: row.documentId ?? null,
  courseId: row.courseId ?? null,
  tags: row.tags,
  anchor: row.anchor ?? null,
  links: row.links,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

/** Every term in the workspace, newest change last, before any filter is applied. */
export function listTerms(workspaceId: string, db: LearningHubDB = getDb()): Term[] {
  return db
    .select()
    .from(terms)
    .where(eq(terms.workspaceId, workspaceId))
    .orderBy(asc(terms.updatedAt))
    .all()
    .map(toTerm)
}

/** The term list a reader sees, with TXM-008's filters and counts. */
export function findTerms(
  workspaceId: string,
  filter: TermFilter = {},
  db: LearningHubDB = getDb(),
): ReturnType<typeof searchTerms> {
  return searchTerms(listTerms(workspaceId, db), filter)
}

export function getTerm(workspaceId: string, id: string, db: LearningHubDB = getDb()): Term | null {
  const row = db
    .select()
    .from(terms)
    .where(and(eq(terms.workspaceId, workspaceId), eq(terms.id, id)))
    .all()[0]
  return row ? toTerm(row) : null
}

function save(workspaceId: string, term: Term, db: LearningHubDB): void {
  const values = {
    workspaceId,
    id: term.id,
    documentId: term.documentId,
    courseId: term.courseId,
    term: term.term,
    definition: term.definition,
    tags: term.tags,
    anchor: term.anchor,
    links: term.links,
    createdAt: term.createdAt,
    updatedAt: term.updatedAt,
  }
  // The key pins the workspace, so a term id from another document would be re-pointed here
  // rather than moved across tenants.
  assertScopeHeld(db, {
    table: terms,
    tableName: 'terms',
    key: and(eq(terms.workspaceId, values.workspaceId), eq(terms.id, values.id)),
    column: terms.documentId,
    expected: values.documentId,
  })
  db.insert(terms)
    .values(values)
    .onConflictDoUpdate({
      target: [terms.workspaceId, terms.id],
      set: values,
      // No setWhere here: the column is nullable, and `= NULL` never matches. The read above is the
      // guard, and it compares null to null like any other value.
    })
    .run()
}

/** Add a term, or return the one already there for the same document and folded spelling. */
export function addWorkspaceTerm(
  input: { workspaceId: string; term: TermInput; now: string },
  db: LearningHubDB = getDb(),
): AddResult {
  const result = addTerm(listTerms(input.workspaceId, db), input.term, input.now)
  if (result.added) save(input.workspaceId, result.term, db)
  return result
}

/** Change one term's own fields; a missing id changes nothing. */
export function editWorkspaceTerm(
  input: {
    workspaceId: string
    id: string
    patch: Partial<Pick<Term, 'term' | 'definition' | 'tags' | 'courseId' | 'anchor'>>
    now: string
  },
  db: LearningHubDB = getDb(),
): Term | null {
  const before = getTerm(input.workspaceId, input.id, db)
  if (!before) return null
  const next = editTerm(listTerms(input.workspaceId, db), input.id, input.patch, input.now).find(
    (term) => term.id === input.id,
  )
  if (!next) return null
  save(input.workspaceId, next, db)
  return next
}

/** Delete a term and drop the links that pointed at it, so no link dangles. */
export function deleteWorkspaceTerm(
  input: { workspaceId: string; id: string },
  db: LearningHubDB = getDb(),
): boolean {
  const before = listTerms(input.workspaceId, db)
  if (!before.some((term) => term.id === input.id)) return false
  const after = deleteTerm(before, input.id)
  db.delete(terms)
    .where(and(eq(terms.workspaceId, input.workspaceId), eq(terms.id, input.id)))
    .run()
  for (const term of after) {
    const was = before.find((row) => row.id === term.id)
    if (was && was.links.length !== term.links.length) save(input.workspaceId, term, db)
  }
  return true
}

/** Link two terms both ways (TXM-006), or explain why the link was refused. */
export function linkWorkspaceTerms(
  input: { workspaceId: string; aId: string; bId: string },
  db: LearningHubDB = getDb(),
): LinkResult {
  const before = listTerms(input.workspaceId, db)
  const result = linkTerms(before, input.aId, input.bId)
  if (result.ok) {
    for (const term of result.terms) {
      const was = before.find((row) => row.id === term.id)
      if (was && was.links.join() !== term.links.join()) save(input.workspaceId, term, db)
    }
  }
  return result
}

export function unlinkWorkspaceTerms(
  input: { workspaceId: string; aId: string; bId: string },
  db: LearningHubDB = getDb(),
): Term[] {
  const before = listTerms(input.workspaceId, db)
  const after = unlinkTerms(before, input.aId, input.bId)
  for (const term of after) {
    const was = before.find((row) => row.id === term.id)
    if (was && was.links.join() !== term.links.join()) save(input.workspaceId, term, db)
  }
  return after
}

/** The tag a glossary card carries in `cards.source`, so one term makes one card (TXM-005). */
export function termCardSource(termId: string): string {
  return `term:${termId}`
}

export interface TermCardInput {
  termId: string
  front: string
  back: string
}

export interface TermCardOutcome {
  created: { termId: string; cardId: number }[]
  /** Terms whose card was already in the deck: a second press adds nothing. */
  skippedExisting: string[]
  /** Terms with no front or no back, which would teach nothing. */
  skippedInvalid: string[]
}

/**
 * TXM-005: turn terms into review cards in one deck, one card per term. The card keeps the term id
 * in its `source` column, which is how a second press is a no-op without a new column on `terms`
 * and without a migration. The rules that decide front and back stay in `@learning-hub/core/terms`
 * (`termToCard`): this function only writes what the caller already decided. Returns null when the
 * deck is gone, so the caller states a failure instead of writing a dangling card.
 */
export function createCardsFromTerms(
  deckId: number,
  items: readonly TermCardInput[],
  opts: { now?: Date; db?: LearningHubDB } = {},
): TermCardOutcome | null {
  const db = opts.db ?? getDb()
  const [deck] = db.select().from(decks).where(eq(decks.id, deckId)).limit(1).all()
  if (!deck) return null
  const due = (opts.now ?? new Date()).toISOString()
  const outcome: TermCardOutcome = { created: [], skippedExisting: [], skippedInvalid: [] }
  const seen = new Set<string>()
  withTransaction((tx) => {
    const scopedDeck = tx
      .select({ workspaceId: decks.workspaceId })
      .from(decks)
      .where(eq(decks.id, deckId))
      .get()
    for (const item of items) {
      if (seen.has(item.termId)) continue
      seen.add(item.termId)
      const front = item.front.trim()
      const back = item.back.trim()
      if (!front || !back) {
        outcome.skippedInvalid.push(item.termId)
        continue
      }
      const source = termCardSource(item.termId)
      const [existing] = tx
        .select({ id: cards.id })
        .from(cards)
        .where(and(eq(cards.deckId, deckId), eq(cards.source, source)))
        .limit(1)
        .all()
      if (existing) {
        outcome.skippedExisting.push(item.termId)
        continue
      }
      const [card] = tx
        .insert(cards)
        .values({
          deckId,
          workspaceId: scopedDeck?.workspaceId ?? null,
          type: 'basic',
          content: { basic: { front, back } },
          due,
          source,
        })
        .returning()
        .all()
      if (card) outcome.created.push({ termId: item.termId, cardId: card.id })
    }
    return outcome
  }, db)
  return outcome
}

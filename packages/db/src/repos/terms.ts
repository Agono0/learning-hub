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
import { getDb, type LearningHubDB } from '../index'
import { terms } from '../schema'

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
  db.insert(terms)
    .values(values)
    .onConflictDoUpdate({ target: [terms.workspaceId, terms.id], set: values })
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

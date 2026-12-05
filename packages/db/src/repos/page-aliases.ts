/**
 * Page aliases a person writes (KNW-282, spec 05.15 KNW-282, migration 711).
 *
 * An alias is a second name for a page: typing `[[alias]]` opens the page. The rows live in
 * `workspace_page_aliases`, which is the table the link resolver already reads
 * (`resolvePageTarget` in core/pages/links.ts), the index writer passes in, and the vault import
 * projects a note title into. This repo is the write path, so every rule is the core module's
 * (`core/links/aliases.ts`): at most 20 aliases per page, 1 to 120 characters, no alias equal to
 * another page's title, no alias another page already owns, and a refusal names the owner.
 *
 * Normalization is stored next to the alias, because the resolver matches on the normalized form:
 * without it "Cafe" and "cafe" are two rows that both match one typed link and the resolver answers
 * ambiguous. It is not a unique index: rows written before migration 711 can already normalize
 * alike, and a refusal that names the owner is better than a constraint that fails at insert time
 * with no page to show.
 *
 * Removing an alias never touches a link stored by id. A link typed by the old name that never
 * resolved is reported back as pending, so the caller can tell the person what still points at it.
 */
import { and, asc, eq, isNull, or } from 'drizzle-orm'
import {
  addAlias,
  removeAlias,
  type AliasCheck,
  type AliasEntry,
  type AliasOwner,
} from '@learning-hub/core/links/aliases'
import { normalizePageTarget } from '@learning-hub/core/pages/links'
import { getDb, type LearningHubDB } from '../client'
import { linkIndexRows, workspacePageAliases, workspacePages } from '../schema'

/** How many typed targets one removal reads, so a workspace with a huge index cannot stall it. */
const PENDING_READ_LIMIT = 5000

export interface StoredPageAlias {
  alias: string
  normalized: string
}

/** The aliases of one page, by name, so the list never reorders between saves. */
export function listPageAliases(
  input: { workspaceId: string; pageId: string },
  opts: { db?: LearningHubDB } = {},
): StoredPageAlias[] {
  const db = opts.db ?? getDb()
  return db
    .select({ alias: workspacePageAliases.alias, normalized: workspacePageAliases.normalized })
    .from(workspacePageAliases)
    .where(
      and(
        eq(workspacePageAliases.workspaceId, input.workspaceId),
        eq(workspacePageAliases.pageId, input.pageId),
      ),
    )
    .orderBy(asc(workspacePageAliases.alias))
    .all()
    .map((row) => ({
      alias: row.alias,
      normalized: row.normalized ?? normalizePageTarget(row.alias),
    }))
}

/** Every alias in the workspace, which is what the clash check needs. */
export function listWorkspaceAliases(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): AliasEntry[] {
  return db
    .select({ pageId: workspacePageAliases.pageId, alias: workspacePageAliases.alias })
    .from(workspacePageAliases)
    .where(eq(workspacePageAliases.workspaceId, workspaceId))
    .all()
}

/** Live pages of the workspace, for the title clash check and to name the owner of a taken name. */
function pageOwners(workspaceId: string, db: LearningHubDB): AliasOwner[] {
  return db
    .select({ pageId: workspacePages.id, title: workspacePages.title })
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all()
}

/**
 * Add one alias to a page. The core rule decides; this stores the row it approves, with the
 * normalized form it computed, so the next check reads the same value the resolver matches.
 */
export function addPageAlias(
  input: { workspaceId: string; pageId: string; alias: string },
  opts: { db?: LearningHubDB } = {},
): AliasCheck {
  const db = opts.db ?? getDb()
  const check = addAlias({
    pageId: input.pageId,
    alias: input.alias,
    existing: listWorkspaceAliases(input.workspaceId, db),
    pages: pageOwners(input.workspaceId, db),
  })
  if (!check.ok) return check
  db.insert(workspacePageAliases)
    .values({
      workspaceId: input.workspaceId,
      alias: check.alias,
      normalized: check.normalized,
      pageId: input.pageId,
      legacyNoteId: null,
    })
    .onConflictDoNothing()
    .run()
  return check
}

export interface AliasRemoval {
  /** False when the page never owned that alias, so a caller can answer 404 instead of "removed". */
  removed: boolean
  /** Links stored by id, which keep their target. */
  keptLinks: number
  /** Typed names that point at the old alias and are still unresolved, now pending. */
  pendingTargets: string[]
}

/** Remove one alias from a page, and report what still points at the old name. */
export function removePageAlias(
  input: { workspaceId: string; pageId: string; alias: string },
  opts: { db?: LearningHubDB } = {},
): AliasRemoval {
  const db = opts.db ?? getDb()
  const normalized = normalizePageTarget(input.alias)
  const owned = listPageAliases({ workspaceId: input.workspaceId, pageId: input.pageId }, { db })
  const match = owned.find((row) => row.normalized === normalized)
  if (!match) return { removed: false, keptLinks: 0, pendingTargets: [] }
  db.delete(workspacePageAliases)
    .where(
      and(
        eq(workspacePageAliases.workspaceId, input.workspaceId),
        eq(workspacePageAliases.pageId, input.pageId),
        eq(workspacePageAliases.alias, match.alias),
      ),
    )
    .run()
  const typed = db
    .select({ typedTarget: linkIndexRows.typedTarget })
    .from(linkIndexRows)
    .where(
      and(
        eq(linkIndexRows.workspaceId, input.workspaceId),
        or(eq(linkIndexRows.resolvedKind, 'none'), isNull(linkIndexRows.resolvedKind)),
      ),
    )
    .limit(PENDING_READ_LIMIT)
    .all()
    .flatMap((row) => (row.typedTarget === null ? [] : [row.typedTarget]))
  const result = removeAlias({ removed: match.alias, linksByAlias: typed, linksById: 0 })
  return { removed: true, keptLinks: result.keptLinks, pendingTargets: result.pendingTargets }
}

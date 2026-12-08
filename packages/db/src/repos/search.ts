/**
 * Global search: FTS5 across the whole knowledge base — notes, cards, lessons,
 * highlights, ideas (migration 003) plus journal entries, quotes, reading
 * sources, projects, mindmaps, canvases, memory palaces, WOOP goals, habits,
 * quick captures, SQ3R sessions and tutor/feynman chats (migration 018) — with
 * a graceful LIKE fallback when FTS5 is unavailable (e.g. a wasm build compiled
 * without it). Read-only — the shadow tables are maintained by migrations.
 */
import { isJournalSearchEnabled } from './journal-privacy'
import { sql } from 'drizzle-orm'
import {
  MARK_END,
  MARK_START,
  SNIPPET_TOKEN_WINDOW,
  buildSnippet,
  parseMarkedSnippet,
  type SnippetRange,
} from '@learning-hub/core/search/snippet'
import type { LearningHubDB } from '../client'

export type SearchKind =
  | 'note'
  | 'card'
  | 'lesson'
  | 'highlight'
  | 'idea'
  | 'journal'
  | 'quote'
  | 'source'
  | 'project'
  | 'mindmap'
  | 'canvas'
  | 'palace'
  | 'goal'
  | 'habit'
  | 'capture'
  | 'sq3r'
  | 'chat'

export const SEARCH_KINDS: readonly SearchKind[] = [
  'note',
  'card',
  'lesson',
  'highlight',
  'idea',
  'journal',
  'quote',
  'source',
  'project',
  'mindmap',
  'canvas',
  'palace',
  'goal',
  'habit',
  'capture',
  'sq3r',
  'chat',
]

export interface SearchHit {
  kind: SearchKind
  id: number
  title: string
  /** Plain text: the engine's window with its markers removed (QRY-005 rule 6). */
  snippet: string
  /** Where the engine's matches sit inside `snippet`, so a client marks without re-matching. */
  snippetRanges: SnippetRange[]
  /** Matches the engine marked in its window; the row says '3 matches' when this is 3. */
  matchCount: number
  /** deep link for the palette (query params included; static-export safe) */
  href: string
}

export interface ScopedSearchOptions {
  /**
   * The workspace a search must stay inside (#7867). When set, every kind the call asks for must
   * be scopable - see {@link UNSCOPABLE_SEARCH_KINDS} - and a call that names an unscopable kind
   * throws rather than answering with that kind's rows from every workspace. Leaving it undefined
   * keeps the historical install-wide behaviour for the callers that have no workspace to pass.
   */
  workspaceId?: string
  /** Optional: a caller may pass options for `matchExpression`/`idClause` alone, which is not a scope. */
  kind?: SearchKind
  /**
   * A scope's kinds (QRY-006): several kinds searched as one page of 25, with
   * `offset` paging. Takes precedence over `kind` when both are given.
   */
  kinds?: readonly SearchKind[]
  offset?: number
  /**
   * Pre-built FTS5 MATCH expression (PGS-041): lets a caller that already
   * parsed the query keep phrases as phrases and exclusions as NOT, instead
   * of going through `ftsExpression`'s plain OR-of-prefixes.
   */
  matchExpression?: string
  /**
   * Per-kind id predicate (PGS-041 column filters): a self-contained clause
   * like `s.id IN (SELECT id FROM notes WHERE ...)`, evaluated per spec with
   * that query's alias for the (id, title) subquery.
   */
  idClause?: (spec: KindSpec, alias: string) => ReturnType<typeof sql> | null
}

export interface SearchResult {
  hasMore?: boolean
  nextOffset?: number | null
  hits: SearchHit[]
  /** which engine answered — surfaced in the UI for honesty */
  mode: 'fts5' | 'like'
  /**
   * Kinds the call asked for by omission - no `kind`, no `kinds` - that a workspace scope cannot
   * reach, and which were therefore not searched (#7867). Present only when something was dropped,
   * so a surface that presents itself as "everything" can say what it did not cover.
   */
  unscopedKinds?: SearchKind[]
}

const PER_KIND = 8

// FTS candidates of one kind are ordered by SQLite's bm25(), where a LOWER value is a better
// match (the scores are negative), with the FTS rowid as a stable tie break. bm25 scores are
// only compared inside one kind's table, never across kinds: hits stay grouped in SPECS order.

/** Per-kind source query (id + title), FTS join and LIKE fallback, deep link. */
interface KindSpec {
  kind: SearchKind
  /** Base table, used by the per-kind filter predicates (PGS-041). */
  table: string
  fts: string
  /** title + WHERE columns for the LIKE fallback */
  like: (like: string) => ReturnType<typeof sql>
  title: ReturnType<typeof sql>
  href: (id: number) => string
}

const SPECS: KindSpec[] = [
  {
    kind: 'note',
    table: 'notes',
    fts: 'fts_notes',
    like: (like) =>
      sql`SELECT id, title FROM notes WHERE title LIKE ${like} OR content LIKE ${like}`,
    title: sql`SELECT id, title FROM notes`,
    href: () => '/notes',
  },
  {
    kind: 'card',
    table: 'cards',
    // Title coalesce mirrors the migration-003 FTS corpus (front → cloze →
    // mcq → typein → grammar) so a hit on an answer/question surfaces the text
    // that matched instead of a bare fallback.
    fts: 'fts_cards',
    like: (like) =>
      sql`SELECT id, substr(coalesce(json_extract(content, '$.basic.front'), coalesce(json_extract(content, '$.cloze.text'), coalesce(json_extract(content, '$.mcq.question'), coalesce(json_extract(content, '$.typein.question'), coalesce(json_extract(content, '$.grammar.sentence'), 'Card'))))), 1, 80) AS title FROM cards WHERE content LIKE ${like} OR coalesce(tags, '') LIKE ${like}`,
    title: sql`SELECT id, substr(coalesce(json_extract(content, '$.basic.front'),
          coalesce(json_extract(content, '$.cloze.text'),
          coalesce(json_extract(content, '$.mcq.question'),
          coalesce(json_extract(content, '$.typein.question'),
          coalesce(json_extract(content, '$.grammar.sentence'), 'Card'))))), 1, 80) AS title FROM cards`,
    href: () => '/decks',
  },
  {
    kind: 'lesson',
    table: 'lessons',
    fts: 'fts_lessons',
    like: (like) =>
      sql`SELECT id, title FROM lessons WHERE title LIKE ${like} OR content LIKE ${like}`,
    title: sql`SELECT id, title FROM lessons`,
    href: (id) => `/courses/lesson?id=${id}`,
  },
  {
    kind: 'highlight',
    table: 'highlights',
    fts: 'fts_highlights',
    like: (like) =>
      sql`SELECT id, substr(coalesce(text, ''), 1, 80) AS title FROM highlights WHERE text LIKE ${like} OR note LIKE ${like}`,
    title: sql`SELECT id, substr(coalesce(text, ''), 1, 80) AS title FROM highlights`,
    href: () => '/reading',
  },
  {
    kind: 'idea',
    table: 'ideas',
    fts: 'fts_ideas',
    like: (like) =>
      sql`SELECT id, title FROM ideas WHERE title LIKE ${like} OR content LIKE ${like}`,
    title: sql`SELECT id, title FROM ideas`,
    href: () => '/ideas',
  },
  {
    kind: 'journal',
    table: 'journal_entries',
    fts: 'fts_journal',
    like: (like) =>
      sql`SELECT id, 'Journal — ' || date AS title FROM journal_entries WHERE coalesce(small_wins, '') || ' ' || coalesce(gratitude, '') || ' ' || coalesce(worry_dump, '') LIKE ${like}`,
    title: sql`SELECT id, 'Journal — ' || date AS title FROM journal_entries`,
    href: () => '/journal',
  },
  {
    kind: 'quote',
    table: 'quotes',
    fts: 'fts_quotes',
    like: (like) =>
      sql`SELECT id, substr(coalesce(text, ''), 1, 80) AS title FROM quotes WHERE text LIKE ${like} OR author LIKE ${like} OR coalesce(context, '') LIKE ${like}`,
    title: sql`SELECT id, substr(coalesce(text, ''), 1, 80) AS title FROM quotes`,
    href: (id) => `/quotes?id=${id}`,
  },
  {
    kind: 'source',
    table: 'sources',
    fts: 'fts_sources',
    like: (like) =>
      sql`SELECT id, title FROM sources WHERE title LIKE ${like} OR content LIKE ${like}`,
    title: sql`SELECT id, title FROM sources`,
    href: () => '/reading',
  },
  {
    kind: 'project',
    table: 'projects',
    fts: 'fts_projects',
    like: (like) =>
      sql`SELECT id, title FROM projects WHERE title LIKE ${like} OR coalesce(description, '') LIKE ${like}`,
    title: sql`SELECT id, title FROM projects`,
    // Promoted projects are listed on /ideas and the row for this id is highlighted (IDE-121);
    // the hit used to link to /courses, which does not list them.
    href: (id) => `/ideas?project=${id}`,
  },
  {
    kind: 'mindmap',
    table: 'mindmaps',
    fts: 'fts_mindmaps',
    like: (like) =>
      sql`SELECT id, title FROM mindmaps WHERE title LIKE ${like} OR coalesce(nodes_json, '') LIKE ${like}`,
    title: sql`SELECT id, title FROM mindmaps`,
    href: () => '/mindmap',
  },
  {
    kind: 'canvas',
    table: 'canvases',
    fts: 'fts_canvases',
    like: (like) =>
      sql`SELECT id, title FROM canvases WHERE title LIKE ${like} OR coalesce(items, '') LIKE ${like}`,
    title: sql`SELECT id, title FROM canvases`,
    href: () => '/canvas',
  },
  {
    kind: 'palace',
    table: 'palaces',
    fts: 'fts_palaces',
    like: (like) =>
      sql`SELECT id, name AS title FROM palaces WHERE name LIKE ${like} OR coalesce(description, '') LIKE ${like}`,
    title: sql`SELECT id, name AS title FROM palaces`,
    href: () => '/palace',
  },
  {
    kind: 'goal',
    table: 'goals',
    fts: 'fts_goals',
    like: (like) =>
      sql`SELECT id, substr(coalesce(wish, ''), 1, 80) AS title FROM goals WHERE wish LIKE ${like} OR coalesce(outcome, '') LIKE ${like} OR coalesce(obstacle, '') LIKE ${like} OR coalesce(if_then_plan, '') LIKE ${like}`,
    title: sql`SELECT id, substr(coalesce(wish, ''), 1, 80) AS title FROM goals`,
    href: () => '/motivation',
  },
  {
    kind: 'habit',
    table: 'habits',
    fts: 'fts_habits',
    like: (like) =>
      sql`SELECT id, name AS title FROM habits WHERE name LIKE ${like} OR coalesce(cue, '') LIKE ${like} OR coalesce(response, '') LIKE ${like}`,
    title: sql`SELECT id, name AS title FROM habits`,
    href: () => '/habits',
  },
  {
    kind: 'capture',
    table: 'quick_captures',
    fts: 'fts_captures',
    like: (like) =>
      sql`SELECT id, substr(coalesce(text, ''), 1, 80) AS title FROM quick_captures WHERE text LIKE ${like} OR coalesce(tags, '') LIKE ${like} OR coalesce(source_title, '') LIKE ${like}`,
    title: sql`SELECT id, substr(coalesce(text, ''), 1, 80) AS title FROM quick_captures`,
    href: () => '/',
  },
  {
    kind: 'sq3r',
    table: 'sq3r_sessions',
    fts: 'fts_sq3r',
    like: (like) =>
      sql`SELECT id, substr(coalesce(nullif(questions, ''), 'SQ3R session'), 1, 80) AS title FROM sq3r_sessions WHERE coalesce(questions, '') LIKE ${like} OR coalesce(survey_headings, '') LIKE ${like} OR coalesce(recite_notes, '') LIKE ${like}`,
    title: sql`SELECT id, substr(coalesce(nullif(questions, ''), 'SQ3R session'), 1, 80) AS title FROM sq3r_sessions`,
    href: () => '/reading',
  },
  {
    kind: 'chat',
    table: 'chat_sessions',
    fts: 'fts_chats',
    like: (like) =>
      sql`SELECT id, coalesce(nullif(title, ''), kind) AS title FROM chat_sessions WHERE coalesce(title, '') LIKE ${like} OR coalesce(messages, '') LIKE ${like}`,
    title: sql`SELECT id, coalesce(nullif(title, ''), kind) AS title FROM chat_sessions`,
    href: () => '/tutor',
  },
]

/** Build an OR-of-prefix-terms MATCH expression; empty for no tokens. */
export function ftsExpression(query: string): string {
  const tokens = query
    .split(/\s+/)
    .map((t) => t.replace(/["*()]/g, '').trim())
    .filter((t) => t.length > 0)
    .slice(0, 6)
  return tokens.map((t) => `"${t}"*`).join(' OR ')
}

/**
 * The kinds a workspace scope cannot reach. `highlights` and `sq3r_sessions` are scopable through
 * their `source_id`; these five have no `workspace_id` and no foreign key to a table that has one
 * (audited against `packages/db/tests/fixtures/schema-ddl.snapshot.sql`), so a search over them is
 * install-wide whatever the caller asks for.
 */
export const UNSCOPABLE_SEARCH_KINDS: readonly SearchKind[] = [
  'journal',
  'mindmap',
  'canvas',
  'capture',
  'chat',
]

/**
 * One predicate per scopable kind, written against the alias the engine hands it: the row id must
 * appear in its own table under the caller's workspace. Kept beside the SPECS rather than inside
 * them so a kind that gains a workspace column is one entry here, not two query edits.
 */
const SCOPE_PREDICATES: Partial<
  Record<SearchKind, (alias: string, ws: string) => ReturnType<typeof sql>>
> = {
  note: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM notes WHERE workspace_id = ${ws})`,
  card: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM cards WHERE workspace_id = ${ws})`,
  lesson: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM lessons WHERE workspace_id = ${ws})`,
  idea: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM ideas WHERE workspace_id = ${ws})`,
  quote: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM quotes WHERE workspace_id = ${ws})`,
  source: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM sources WHERE workspace_id = ${ws})`,
  project: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM projects WHERE workspace_id = ${ws})`,
  palace: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM palaces WHERE workspace_id = ${ws})`,
  goal: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM goals WHERE workspace_id = ${ws})`,
  habit: (a, ws) => sql`${sql.raw(a)}.id IN (SELECT id FROM habits WHERE workspace_id = ${ws})`,
  // Both reach a workspace through the source they were made from.
  highlight: (a, ws) =>
    sql`${sql.raw(a)}.id IN (SELECT h.id FROM highlights h JOIN sources s2 ON s2.id = h.source_id WHERE s2.workspace_id = ${ws})`,
  sq3r: (a, ws) =>
    sql`${sql.raw(a)}.id IN (SELECT q.id FROM sq3r_sessions q JOIN sources s2 ON s2.id = q.source_id WHERE s2.workspace_id = ${ws})`,
}

export function searchAll(
  db: LearningHubDB,
  query: string,
  limit = 24,
  options?: ScopedSearchOptions,
): SearchResult {
  // A caller may pass options for `matchExpression` alone, which is not a scope.
  // Journal text is searchable only after the person turned it on (spec 33.05 JRA-503). The gate is
  // applied first, so a caller asking for every kind still never sees journal rows it may not read.
  const journalOn = isJournalSearchEnabled(db)
  const visible = journalOn ? SPECS : SPECS.filter((spec) => spec.kind !== 'journal')
  const kindList =
    options?.kinds && options.kinds.length > 0
      ? options.kinds
      : options?.kind !== undefined
        ? [options.kind]
        : null
  const scoped = kindList !== null
  let specs = kindList === null ? visible : visible.filter((spec) => kindList.includes(spec.kind))
  // A scoped call over a kind that cannot be scoped would answer with every workspace's rows and
  // look correct. A caller that NAMED the kind is asking for those rows, so it is refused. A caller
  // that named nothing is asking for everything it can see, so the kinds with no workspace path are
  // dropped and reported in `unscopedKinds` instead of failing the whole search (#7867): refusing
  // would turn a scoping fix into a broken feature, and the next person to hit it would widen the
  // scope to make search work again.
  const workspaceId = options?.workspaceId
  const scoping = workspaceId !== undefined && workspaceId !== ''
  let unscopedKinds: SearchKind[] = []
  if (scoping) {
    const unscopable = specs.filter((spec) => !SCOPE_PREDICATES[spec.kind]).map((spec) => spec.kind)
    if (unscopable.length > 0) {
      if (kindList !== null) {
        throw new Error(
          `searchAll: cannot scope ${unscopable.join(', ')} to a workspace: no workspace_id and no path to one (#7867)`,
        )
      }
      unscopedKinds = unscopable
      specs = specs.filter((spec) => SCOPE_PREDICATES[spec.kind] !== undefined)
    }
  }
  /** The workspace predicate for one kind, or null when the call is not scoped. */
  const scopeFor = (spec: KindSpec, alias: string) =>
    workspaceId === undefined || workspaceId === ''
      ? null
      : (SCOPE_PREDICATES[spec.kind]?.(alias, workspaceId) ?? null)
  const boundedLimit = Number.isFinite(limit) ? Math.max(1, Math.min(100, Math.floor(limit))) : 24
  const offset =
    scoped && Number.isFinite(options!.offset)
      ? Math.max(0, Math.min(5000, Math.floor(options!.offset ?? 0)))
      : 0
  const page = (hits: SearchHit[], mode: SearchResult['mode']): SearchResult => {
    const result: SearchResult = !scoped
      ? { hits: hits.slice(0, boundedLimit), mode }
      : (() => {
          const hasMore = hits.length > boundedLimit && offset + boundedLimit <= 5000
          return {
            hits: hits.slice(0, boundedLimit),
            mode,
            hasMore,
            nextOffset: hasMore ? offset + boundedLimit : null,
          }
        })()
    return unscopedKinds.length > 0 ? { ...result, unscopedKinds } : result
  }
  const take = scoped ? boundedLimit + 1 : PER_KIND
  // A NUL (or other C0 control) in the term makes SQLite fail with "unterminated string" (500).
  const q = query.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
  if (!q || !specs.length) return page([], 'fts5')

  // FTS5 first; fall back to LIKE when the shadow tables are missing
  let ftsAvailable = false
  try {
    const probe = db.all<{ name: string }>(
      sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'fts_notes'`,
    )
    ftsAvailable = probe.length > 0
  } catch {
    ftsAvailable = false
  }

  if (ftsAvailable) {
    const match = options?.matchExpression ?? ftsExpression(q)
    if (!match) return page([], 'fts5')
    const hits: SearchHit[] = []
    for (const spec of specs) {
      // Only query kinds whose shadow table actually exists (older databases
      // created before migration 018 pre-apply still work mid-migration).
      const exists = db.all<{ name: string }>(
        sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ${spec.fts}`,
      )
      if (exists.length === 0) continue
      const clause = options?.idClause?.(spec, 's')
      const scope = scopeFor(spec, 's')
      // QRY-005 rule 6/7: the engine marks what it matched with private-use markers over a
      // 24-token window; the 160-character cut happens in code, on word boundaries.
      const rows = db.all<{ id: number; title: string; marked: string }>(
        sql`SELECT s.id AS id, s.title AS title,
              snippet(${sql.raw(spec.fts)}, 1, ${MARK_START}, ${MARK_END}, '…', ${SNIPPET_TOKEN_WINDOW}) AS marked
            FROM ${sql.raw(spec.fts)} f
            JOIN (${spec.title}) s ON s.id = f.ref
            WHERE ${sql.raw(spec.fts)} MATCH ${match}
            ${clause ? sql`AND (${clause})` : sql``}
            ${scope ? sql`AND (${scope})` : sql``}
            ORDER BY bm25(${sql.raw(spec.fts)}) ASC, f.rowid ASC
            LIMIT ${take} OFFSET ${offset}`,
      )
      for (const r of rows) {
        const marked = parseMarkedSnippet(r.marked ?? '')
        hits.push({
          kind: spec.kind,
          id: r.id,
          title: r.title,
          snippet: marked?.text ?? '',
          snippetRanges: marked?.ranges ?? [],
          matchCount: marked?.matchCount ?? 0,
          href: spec.href(r.id),
        })
      }
    }
    return page(hits, 'fts5')
  }

  // LIKE fallback — substring match over the same surfaces
  const like = `%${q.replace(/[%_]/g, '')}%`
  const hits: SearchHit[] = []
  for (const spec of specs) {
    const clause = options?.idClause?.(spec, 'x')
    const scope = scopeFor(spec, 'x')
    const where =
      clause && scope ? sql`(${clause}) AND (${scope})` : (clause ?? scope)
    const rows = db.all<{ id: number; title: string }>(
      sql`SELECT * FROM (${spec.like(like)}) x ${where ? sql`WHERE ${where}` : sql``} ORDER BY id ASC LIMIT ${scoped ? take : boundedLimit} OFFSET ${offset}`,
    )
    for (const r of rows) {
      // No FTS, so no engine marks: the title is the snippet and the shared builder marks the
      // substring the LIKE found. Documented fallback, never the FTS path.
      const built = buildSnippet({ text: r.title ?? '', query: q })
      hits.push({
        kind: spec.kind,
        id: r.id,
        title: r.title,
        snippet: r.title ?? '',
        snippetRanges: built?.ranges ?? [],
        matchCount: built ? built.ranges.length : 0,
        href: spec.href(r.id),
      })
    }
  }
  return page(hits, 'like')
}

/**
 * How many hits each kind holds for `query` (QRY-006 rule 7: an `All` overview shows a count per
 * group, and 'See all N in Notes' needs N). Same MATCH expression and same LIKE fallback as
 * {@link searchAll}, one count per kind, so the number a group shows is the number the scope will
 * return. Kinds whose shadow table is missing count zero rather than throwing.
 */
export function countAll(
  db: LearningHubDB,
  query: string,
  options?: { matchExpression?: string; limitPerKind?: number; workspaceId?: string },
): Record<SearchKind, number> {
  const counts = Object.fromEntries(SEARCH_KINDS.map((kind) => [kind, 0])) as Record<
    SearchKind,
    number
  >
  const q = query.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
  if (!q) return counts
  let ftsAvailable = false
  try {
    ftsAvailable =
      db.all<{ name: string }>(
        sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'fts_notes'`,
      ).length > 0
  } catch {
    ftsAvailable = false
  }
  const match = ftsAvailable ? (options?.matchExpression ?? ftsExpression(q)) : ''
  const like = `%${q.replace(/[%_]/g, '')}%`
  const workspaceId = options?.workspaceId
  const scoping = workspaceId !== undefined && workspaceId !== ''
  for (const spec of SPECS) {
    try {
      // A kind with no workspace path is not searched at all under a scope, so it counts zero: the
      // number a group shows has to be the number a scoped search returns (#7867).
      const predicate = scoping ? SCOPE_PREDICATES[spec.kind] : undefined
      if (scoping && predicate === undefined) {
        counts[spec.kind] = 0
        continue
      }
      // The predicate is written against the alias the query gives the source table: `s` in the FTS
      // join, `x` in the LIKE subquery, exactly as `searchAll` hands it.
      const scoped =
        predicate === undefined ? null : (alias: string) => predicate(alias, workspaceId as string)
      if (ftsAvailable && match) {
        const scope = scoped?.('s') ?? null
        const exists = db.all<{ name: string }>(
          sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ${spec.fts}`,
        )
        if (exists.length === 0) continue
        // The predicate reads the source table, so a scoped count joins the same row set the search
        // reads; the unscoped count keeps the historical query byte for byte.
        const [row] =
          scope === null
            ? db.all<{ n: number }>(
                sql`SELECT count(*) AS n FROM ${sql.raw(spec.fts)} WHERE ${sql.raw(spec.fts)} MATCH ${match}`,
              )
            : db.all<{ n: number }>(
                sql`SELECT count(*) AS n FROM ${sql.raw(spec.fts)} f JOIN (${spec.title}) s ON s.id = f.ref WHERE ${sql.raw(spec.fts)} MATCH ${match} AND (${scope})`,
              )
        counts[spec.kind] = Number(row?.n ?? 0)
      } else {
        const scope = scoped?.('x') ?? null
        const [row] =
          scope === null
            ? db.all<{ n: number }>(sql`SELECT count(*) AS n FROM (${spec.like(like)}) x`)
            : db.all<{ n: number }>(
                sql`SELECT count(*) AS n FROM (${spec.like(like)}) x WHERE ${scope}`,
              )
        counts[spec.kind] = Number(row?.n ?? 0)
      }
    } catch {
      counts[spec.kind] = 0
    }
  }
  return counts
}

/**
 * Filtered search over the same index (spec 04.02 PGS-041). Takes the parsed
 * query from `@learning-hub/core/search/query-parser` so there is exactly one
 * parser and one executor: phrases stay phrases, exclusions become FTS5 `NOT`,
 * and the column filters narrow each kind through its own table.
 *
 * A filter is answered per kind, from the column reality of each table
 * (verified against schema.ts): kinds without the data are excluded, and the
 * filter comes back in `unsupported` with the kinds that could not answer, so
 * nothing is dropped silently. A filter no searched kind can answer stays a
 * plain `key:value` entry.
 */
export interface ParsedSearchResult extends SearchResult {
  unsupported: string[]
}

/** The MATCH expression for a parsed query: OR of phrases and prefixes, minus exclusions. */
export function ftsExpressionFor(parsed: {
  terms: string[]
  phrases: string[]
  excluded: string[]
}): string {
  const clean = (value: string) => value.replace(/["*()]/g, '').trim()
  const parts: string[] = []
  for (const phrase of parsed.phrases) {
    const value = clean(phrase)
    if (value) parts.push(`"${value}"`)
  }
  for (const term of parsed.terms) {
    const value = clean(term)
    if (value) parts.push(`"${value}"*`)
  }
  if (parts.length === 0) return ''
  const positive = parts.length === 1 ? parts[0] : `(${parts.join(' OR ')})`
  const excluded = parsed.excluded.map(clean).filter((value) => value.length > 0)
  if (excluded.length === 0) return positive
  const negative = excluded.map((value) => `"${value}"*`).join(' ')
  return `(${positive}) NOT (${negative})`
}

/** What each kind's table can answer (columns verified in schema.ts). */
interface FilterCaps {
  /** json-array `tags` column */
  tags?: boolean
  /** exact-match `source` column */
  source?: boolean
  /** ISO `created_at` column */
  createdAt?: boolean
  /** text column probed for links */
  linkColumn?: string
  /** highlights join key: card_id for cards, source_id for reading sources */
  highlightRef?: 'card_id' | 'source_id'
  /** SQL fragment for the display title, matched against the base table */
  titleExpr?: string
  /** FSRS due column (cards only) */
  due?: boolean
}

const CAPS: Partial<Record<SearchKind, FilterCaps>> = {
  note: { createdAt: true, linkColumn: 'content', titleExpr: 'title' },
  card: {
    tags: true,
    source: true,
    createdAt: true,
    linkColumn: 'content',
    highlightRef: 'card_id',
    due: true,
    titleExpr: `coalesce(json_extract(content, '$.basic.front'), json_extract(content, '$.cloze.text'), json_extract(content, '$.mcq.question'), json_extract(content, '$.typein.question'), json_extract(content, '$.grammar.sentence'), 'Card')`,
  },
  lesson: { createdAt: true, linkColumn: 'content', titleExpr: 'title' },
  highlight: { createdAt: true, titleExpr: 'text' },
  idea: { tags: true, createdAt: true, linkColumn: 'content', titleExpr: 'title' },
  journal: { createdAt: true, titleExpr: `'Journal — ' || date` },
  quote: { tags: true, createdAt: true, titleExpr: 'text' },
  source: { highlightRef: 'source_id', linkColumn: 'content', titleExpr: 'title' },
  project: { titleExpr: 'title' },
  mindmap: { titleExpr: 'title' },
  canvas: { titleExpr: 'title' },
  palace: { titleExpr: 'name' },
  goal: { titleExpr: 'wish' },
  habit: { titleExpr: 'name' },
  capture: { tags: true, createdAt: true, linkColumn: 'text', titleExpr: 'text' },
  sq3r: { titleExpr: 'questions' },
  chat: { titleExpr: 'title' },
}

/**
 * Filters with at least one kind behind them. The help sheet reads this list,
 * so it can never teach syntax the executor ignores.
 */
export const SUPPORTED_SEARCH_FILTERS: readonly string[] = [
  'kind',
  'tag',
  'source',
  'before',
  'after',
  'has',
  'title',
  'due',
  'created',
]

/**
 * QRY-002 extra operators this executor answers with real columns (the rest
 * are reported as not applied). The route and the help sheet read this list.
 */
export const APPLIED_EXTRA_FILTERS = ['title', 'due', 'created'] as const

/**
 * Bounds for a date expression (`<7d`, `>2026-01-01`, or a plain day). A
 * past-looking column (created_at) reads `<7d` as "within the last 7 days"; a
 * future-looking column (due) reads it as "due within the next 7 days". A
 * plain date means that whole day. `<` and `<=` agree at day granularity.
 */
function dateBounds(
  expr: string,
  now: number,
  direction: 'past' | 'future',
): { ge?: string; lt?: string } | null {
  const DAY = 24 * 60 * 60 * 1000
  const iso = (t: number) => new Date(t).toISOString()
  const nextDay = (d: string) => iso(Date.parse(`${d}T00:00:00.000Z`) + DAY)
  const rel = /^(?:<=|<|>=|>)(\d{1,4})d$/.exec(expr)
  if (rel) {
    const n = Number(rel[1])
    if (n <= 0) return null
    const under = expr.startsWith('<')
    if (direction === 'past') {
      const bound = iso(now - n * DAY)
      return under ? { ge: bound } : { lt: bound }
    }
    const bound = iso(now + n * DAY)
    return under ? { lt: bound } : { ge: bound }
  }
  const cmp = /^(<=|>=|<|>)(\d{4}-\d{2}-\d{2})$/.exec(expr)
  if (cmp) {
    const [, op, d] = cmp
    if (op === '>') return { ge: nextDay(d) }
    if (op === '>=') return { ge: d }
    if (op === '<') return { lt: d }
    return { lt: nextDay(d) }
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(expr)) return { ge: expr, lt: nextDay(expr) }
  return null
}

const boundsSql = (column: ReturnType<typeof sql.raw>, bounds: { ge?: string; lt?: string }) => {
  const parts = [
    bounds.ge ? sql`${column} >= ${bounds.ge}` : null,
    bounds.lt ? sql`${column} < ${bounds.lt}` : null,
  ].filter((part): part is NonNullable<typeof part> => part !== null)
  return sql.join(parts, sql` AND `)
}

/** The SQL predicate for one filter on one kind, or null when the kind cannot answer it. */
function filterPredicate(
  spec: KindSpec,
  filter: { key: string; value: string; negated?: boolean },
  now: number,
): ReturnType<typeof sql> | null {
  const caps = CAPS[spec.kind]
  if (!caps) return null
  const table = sql.raw(spec.table)
  const value = filter.value
  switch (filter.key) {
    case 'tag': {
      if (!caps.tags) return null
      const wanted = value.replace(/^#/, '').toLocaleLowerCase()
      // Exact tag or any descendant (`bio` matches `bio/cells`), case-folded.
      return sql`EXISTS (SELECT 1 FROM json_each(${table}.tags) je WHERE lower(je.value) = ${wanted} OR lower(je.value) LIKE ${`${wanted}/%`})`
    }
    case 'source':
      if (!caps.source) return null
      return sql`lower(${table}.source) = ${value.toLocaleLowerCase()}`
    case 'before':
      // End-exclusive: before 2026-01-01 means strictly earlier than its start.
      if (!caps.createdAt) return null
      return sql`${table}.created_at < ${value}`
    case 'after':
      // Start-inclusive: after 2026-01-01 includes that whole day.
      if (!caps.createdAt) return null
      return sql`${table}.created_at >= ${value}`
    case 'has':
      if (value === 'link' && caps.linkColumn) {
        const col = sql.raw(`${spec.table}.${caps.linkColumn}`)
        return sql`(${col} LIKE '%](%' OR ${col} LIKE '%http%')`
      }
      if (value === 'highlight' && caps.highlightRef) {
        const ref = sql.raw(caps.highlightRef)
        return sql`EXISTS (SELECT 1 FROM highlights h WHERE h.${ref} = ${table}.id)`
      }
      return null
    case 'title': {
      if (!caps.titleExpr) return null
      const expr = sql.raw(caps.titleExpr)
      const needle = value.replace(/[%_]/g, '')
      if (!needle) return null
      return filter.negated
        ? sql`${expr} NOT LIKE ${`%${needle}%`}`
        : sql`${expr} LIKE ${`%${needle}%`}`
    }
    case 'due': {
      if (!caps.due) return null
      const bounds = dateBounds(value, now, 'future')
      if (!bounds) return null
      const clause = boundsSql(sql.raw(`${spec.table}.due`), bounds)
      return filter.negated ? sql`NOT (${clause})` : clause
    }
    case 'created': {
      if (!caps.createdAt) return null
      const bounds = dateBounds(value, now, 'past')
      if (!bounds) return null
      const clause = boundsSql(sql.raw(`${spec.table}.created_at`), bounds)
      return filter.negated ? sql`NOT (${clause})` : clause
    }
    default:
      return null
  }
}

export function searchAllParsed(
  db: LearningHubDB,
  parsed: {
    terms: string[]
    phrases: string[]
    excluded: string[]
    filters: { key: string; value: string; negated?: boolean }[]
  },
  limit = 24,
  options?: {
    extraUnsupported?: readonly string[]
    /** PGS-041-only operators the route applies here (title, due, created). */
    extraFilters?: readonly { key: string; value: string; negated?: boolean }[]
    /** Clock for relative date expressions; tests pin it. */
    now?: number
    /** The workspace a search must stay inside (#7867); see {@link ScopedSearchOptions}. */
    workspaceId?: string
  },
): ParsedSearchResult {
  const now = options?.now ?? Date.now()
  const text = [...parsed.phrases.map((p) => `"${p}"`), ...parsed.terms].join(' ')
  const match = ftsExpressionFor(parsed)
  const kinds = parsed.filters
    .filter((f) => f.key === 'kind')
    .map((f) => f.value)
    .filter((value): value is SearchKind => (SEARCH_KINDS as readonly string[]).includes(value))
  // A `kind:` operator can name a kind with no workspace path. Under a scope those are dropped and
  // reported rather than thrown, for the same reason the engine drops them when nothing is named: a
  // query a person typed must not turn into a failed search (#7867).
  const parsedScope = options?.workspaceId !== undefined && options?.workspaceId !== ''
  const unscopableNamed = parsedScope ? kinds.filter((kind) => !SCOPE_PREDICATES[kind]) : []
  const scopeKinds =
    unscopableNamed.length === 0 ? kinds : kinds.filter((kind) => SCOPE_PREDICATES[kind])
  const journalOn = isJournalSearchEnabled(db)
  const visible = journalOn ? SPECS : SPECS.filter((spec) => spec.kind !== 'journal')
  const specs =
    scopeKinds.length === 0 ? visible : visible.filter((spec) => scopeKinds.includes(spec.kind))

  // Per filter: which kinds answer it. Unanswered kinds are excluded from its
  // results and disclosed, never silently dropped.
  const unsupported: string[] = []
  const active: { key: string; value: string; negated?: boolean }[] = []
  const allFilters = [...parsed.filters, ...(options?.extraFilters ?? [])]
  for (const filter of allFilters) {
    if (filter.key === 'kind') continue
    const answered = specs.filter((spec) => filterPredicate(spec, filter, now) !== null)
    const label = `${filter.negated ? '-' : ''}${filter.key}:${filter.value}`
    if (answered.length === 0) {
      unsupported.push(label)
    } else {
      active.push(filter)
      const excluded = specs.filter((spec) => !answered.includes(spec)).map((spec) => spec.kind)
      if (excluded.length > 0 && excluded.length < specs.length)
        unsupported.push(`${label} (no data on: ${excluded.join(', ')})`)
    }
  }
  for (const extra of options?.extraUnsupported ?? []) unsupported.push(extra)

  const idClause = (spec: KindSpec, alias: string) => {
    if (active.length === 0) return null
    const parts = active
      .map((filter) => filterPredicate(spec, filter, now))
      .filter((part): part is NonNullable<typeof part> => part !== null)
    // A kind that cannot answer every active filter cannot satisfy the query,
    // so it matches nothing; the disclosure in `unsupported` names it.
    if (parts.length !== active.length) return sql`1 = 0`
    return sql`${sql.raw(alias)}.id IN (SELECT id FROM ${sql.raw(spec.table)} WHERE ${sql.join(parts, sql` AND `)})`
  }

  if (!match) return { hits: [], mode: 'fts5', unsupported }

  if (scopeKinds.length === 0 && unscopableNamed.length > 0) {
    // Every kind the query named is one a scope cannot reach, so nothing is searched and the answer
    // says which kinds those were instead of looking like an empty index.
    return { hits: [], mode: 'fts5', unsupported, unscopedKinds: unscopableNamed }
  }

  if (scopeKinds.length === 0) {
    const result = searchAll(db, text, limit, {
      matchExpression: match,
      idClause,
      workspaceId: options?.workspaceId,
    })
    return { ...result, unsupported }
  }

  const perKind = Math.max(1, Math.ceil(limit / scopeKinds.length))
  const hits: SearchHit[] = []
  let mode: SearchResult['mode'] = 'fts5'
  for (const kind of scopeKinds) {
    const result = searchAll(db, text, perKind, {
      kind,
      matchExpression: match,
      idClause,
      workspaceId: options?.workspaceId,
    })
    mode = result.mode
    hits.push(...result.hits)
  }
  return {
    hits: hits.slice(0, limit),
    mode,
    unsupported,
    ...(unscopableNamed.length > 0 ? { unscopedKinds: unscopableNamed } : {}),
  }
}

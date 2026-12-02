/**
 * /api/search — global search for the ⌘K palette (M5): FTS5 across notes,
 * cards, lessons, highlights and ideas, with a LIKE fallback — UNIFIED with
 * the SP task list since S3-38: open (and done) tasks rank in the same
 * result set through the core search engine (`searchTasks`: title-prefix >
 * title-substring > notes, won't-do work excluded per S3-66), so one box
 * finds both your knowledge and your work.
 */
import {
  listTaskItems,
  searchAll,
  searchAllParsed,
  SEARCH_KINDS,
  SUPPORTED_SEARCH_FILTERS,
  APPLIED_EXTRA_FILTERS,
  type SearchKind,
} from '@learning-hub/db'
import { searchTasks, taskToSearchDoc } from '@learning-hub/core'
import {
  OPERATORS,
  parseOperatorQuery,
  toParsedQuery,
} from '@learning-hub/core/search/query-parser'
import { resolveTagChips } from '@learning-hub/core/search/tag-chips'
import { buildSnippet } from '@learning-hub/core/search/snippet'
import { db } from '@/lib/db'
import { liveTagRegistry } from '@/lib/tag-registry'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** GET /api/search?q=… — top hits across every knowledge surface + tasks. */
function tagChips(parsed: ReturnType<typeof parseOperatorQuery>) {
  const registry = liveTagRegistry()
  if (!registry) return []
  const filters = parsed.ast.groups
    .flatMap((group) => group.terms)
    .flatMap((term) =>
      term.type === 'operator'
        ? [{ key: term.name, value: term.value, negated: term.negated }]
        : [],
    )
  return resolveTagChips(filters, registry)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const q = (url.searchParams.get('q') ?? '').slice(0, 200)
  const kind = url.searchParams.get('kind') ?? 'all'
  if (kind !== 'all' && kind !== 'task' && !SEARCH_KINDS.includes(kind as SearchKind))
    return Response.json({ ok: false, error: 'unknown search kind' }, { status: 400 })
  const number = (name: string, fallback: number, min: number, max: number) => {
    const raw = url.searchParams.get(name)
    if (raw === null) return fallback
    if (!/^\d+$/.test(raw)) return null
    const value = Number(raw)
    return Number.isSafeInteger(value) && value >= min && value <= max ? value : null
  }
  const limit = number('limit', 24, 1, 50)
  const offset = number('offset', 0, 0, 5000)
  if (limit === null || offset === null || ((kind === 'all' || kind === 'task') && offset !== 0))
    return Response.json({ ok: false, error: 'invalid search bounds' }, { status: 400 })
  const scoped = kind !== 'all' && kind !== 'task'
  // PGS-041: one parser, one executor. Operator syntax (filters, phrases,
  // exclusions) routes through the parsed executor; a plain query keeps the
  // original path byte for byte. Errors are structured with their character
  // ranges so the page underlines them instead of re-parsing a message.
  const operatorParsed = parseOperatorQuery(q)
  const parsedQuery = toParsedQuery(operatorParsed)
  const extraTerms = operatorParsed.ast.groups
    .flatMap((group) => group.terms)
    .filter(
      (term): term is Extract<typeof term, { type: 'operator' }> =>
        term.type === 'operator' &&
        !['tag', 'kind', 'source', 'before', 'after', 'has'].includes(term.name),
    )
  // The extras this executor answers (real columns); the rest are reported.
  const extraFilters = extraTerms
    .filter((term) => (APPLIED_EXTRA_FILTERS as readonly string[]).includes(term.name))
    .map((term) => ({ key: term.name, value: term.value, negated: term.negated }))
  const extraOperators = extraTerms
    .filter((term) => !(APPLIED_EXTRA_FILTERS as readonly string[]).includes(term.name))
    .map((term) => `${term.negated ? '-' : ''}${term.name}:${term.value}`)
  const usesOperators =
    parsedQuery.filters.length > 0 ||
    parsedQuery.excluded.length > 0 ||
    parsedQuery.phrases.length > 0 ||
    extraOperators.length > 0
  const result =
    kind === 'task'
      ? { hits: [], mode: 'fts5' as const, unsupported: [] as string[] }
      : usesOperators
        ? searchAllParsed(db, parsedQuery, limit, {
            extraUnsupported: extraOperators,
            extraFilters,
          })
        : {
            ...searchAll(db, q, limit, scoped ? { kind: kind as SearchKind, offset } : undefined),
            unsupported: [] as string[],
          }

  // Task hits ride the SAME envelope (kind `task`) so palette and /search
  // render them like any other surface. Done tasks are included (the hit
  // carries `done: true` — searching "did I already do X?" is a real query)
  // and cap at 8 so a task pile can't drown the knowledge surfaces.
  const taskHits =
    (kind === 'all' || kind === 'task') && q.trim()
      ? searchTasks(
          listTaskItems({
            projectId: 'any',
            parentId: 'any',
            includeDone: true,
            includeWontdo: false,
            limit: 1000,
          })
            .map((task) => taskToSearchDoc(task))
            .filter((doc) => doc !== null),
          q,
          { includeDone: true, limit: 8 },
        ).map((hit) => ({
          kind: 'task',
          id: hit.doc.task.id,
          title: hit.doc.task.title,
          snippet: hit.doc.task.notes ?? '',
          href: '/tasks',
          done: hit.doc.task.isDone,
        }))
      : []

  // COL-123 / QRY-005: a hit carries the ranges of the match inside its snippet, so the page marks
  // exactly what the engine matched and never re-finds the words itself. Knowledge hits come from
  // the FTS engine, which marked its own matches; task hits come from the core task search, which
  // has no engine marks, so the shared builder marks the words it matched there.
  const hits = [...taskHits, ...result.hits].map((hit) => {
    if ('snippetRanges' in hit && Array.isArray(hit.snippetRanges)) return hit
    const snippet = typeof hit.snippet === 'string' ? hit.snippet : ''
    const built = snippet ? buildSnippet({ text: snippet, query: q }) : null
    return { ...hit, snippetRanges: built?.ranges ?? [], matchCount: built?.ranges.length ?? 0 }
  })
  // Existing callers without scope/bounds retain their original envelope.
  const detailed = ['kind', 'limit', 'offset'].some((key) => url.searchParams.has(key))
  return Response.json({
    ok: true,
    hits,
    mode: result.mode,
    // Additive: operator-aware clients underline `errors`, render `filters`
    // as chips, and say which filters this index did not apply.
    errors: operatorParsed.errors,
    // PGS-041 rule 6: one chip per tag operator; a deleted tag is `dead` and
    // the rest of the query still ran.
    tagChips: tagChips(operatorParsed),
    filters: [...parsedQuery.filters, ...extraFilters],
    unsupported: result.unsupported,
    // The page builds its operator help from these, so the sheet can never
    // advertise a filter the executor does not apply.
    operatorSupport: {
      supported: [...SUPPORTED_SEARCH_FILTERS],
      recognized: [...OPERATORS],
    },
    ...(detailed
      ? {
          scope: kind,
          hasMore: result.hasMore ?? false,
          nextOffset: result.nextOffset ?? null,
          limitedOverview: kind === 'all',
          taskCap: kind === 'all' || kind === 'task' ? 8 : null,
        }
      : {}),
  })
})

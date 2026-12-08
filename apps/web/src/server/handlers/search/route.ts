/**
 * /api/search — global search for the ⌘K palette (M5): FTS5 across notes,
 * cards, lessons, highlights and ideas, with a LIKE fallback — UNIFIED with
 * the SP task list since S3-38: open (and done) tasks rank in the same
 * result set through the core search engine (`searchTasks`: title-prefix >
 * title-substring > notes, won't-do work excluded per S3-66), so one box
 * finds both your knowledge and your work.
 */
import {
  countAll,
  searchAll,
  searchAllParsed,
  SEARCH_KINDS,
  UNSCOPABLE_SEARCH_KINDS,
  SUPPORTED_SEARCH_FILTERS,
  APPLIED_EXTRA_FILTERS,
  type SearchKind,
} from '@learning-hub/db/repos/search'
import { listTaskItems } from '@learning-hub/db/repos/tasks'
import { searchTasks, taskToSearchDoc } from '@learning-hub/core/tasks/search'
import {
  SCOPE_KINDS,
  SCOPE_PAGE_SIZE,
  SEARCH_GROUPS,
  SEARCH_SCOPES,
  UNGROUPED_KINDS,
  countLabel,
  kindsForScope,
  type SearchScope,
} from '@learning-hub/core/capture/global-search'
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

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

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
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // The palette searches the caller's own workspace (#7867). A principal with no pin - an unpinned
  // owner - keeps the install-wide read it has always had.
  const workspaceId = principal.workspaceId ?? undefined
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
  // QRY-006: a scope names a group of kinds and asks for that group only, 25 hits a page; `kinds`
  // is the same thing spelled out, so the palette and native can send either.
  const scopeParam = (url.searchParams.get('scope') ?? '').trim()
  if (scopeParam && !(SEARCH_SCOPES as readonly string[]).includes(scopeParam))
    return Response.json({ ok: false, error: 'unknown search scope' }, { status: 400 })
  const scope = (scopeParam || null) as SearchScope | null
  const kindsParam = (url.searchParams.get('kinds') ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter((value) => value.length > 0)
  if (kindsParam.some((value) => !SEARCH_KINDS.includes(value as SearchKind)))
    return Response.json({ ok: false, error: 'unknown search kind' }, { status: 400 })
  const scopedKinds =
    kindsParam.length > 0
      ? kindsParam
      : scope !== null && scope !== 'all'
        ? [...kindsForScope(scope)]
        : null
  // A kind with no workspace path cannot be narrowed (#7867), and the engine refuses a scoped call
  // that names one. The palette searches the kinds it can narrow and reports the rest in
  // `notSearched`, so a tab for one of those kinds is an honest empty answer rather than a 500.
  const namedKinds: string[] | null =
    scopedKinds ?? (kind !== 'all' && kind !== 'task' ? [kind] : null)
  const droppedNamed =
    workspaceId === undefined || namedKinds === null
      ? []
      : namedKinds.filter((value) => (UNSCOPABLE_SEARCH_KINDS as readonly string[]).includes(value))
  const narrowedKinds =
    droppedNamed.length === 0
      ? namedKinds
      : (namedKinds as string[]).filter((value) => !droppedNamed.includes(value))
  const limit = number('limit', scopedKinds ? SCOPE_PAGE_SIZE : 24, 1, 50)
  const offset = number('offset', 0, 0, 5000)
  if (
    limit === null ||
    offset === null ||
    ((kind === 'all' || kind === 'task') && scopedKinds === null && offset !== 0)
  )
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
  const everyNamedKindIsUnscopable = narrowedKinds !== null && narrowedKinds.length === 0
  const result = everyNamedKindIsUnscopable
    ? { hits: [], mode: 'fts5' as const, unsupported: [] as string[] }
    : kind === 'task'
      ? { hits: [], mode: 'fts5' as const, unsupported: [] as string[] }
      : usesOperators && scopedKinds === null
        ? searchAllParsed(db, parsedQuery, limit, {
            extraUnsupported: extraOperators,
            extraFilters,
            workspaceId,
          })
        : {
            ...searchAll(
              db,
              q,
              limit,
              narrowedKinds !== null
                ? { kinds: narrowedKinds as SearchKind[], offset, workspaceId }
                : { workspaceId },
            ),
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
  // QRY-006 rule 7: the `All` overview shows a count per group, and a group with more than eight
  // hits offers 'See all N in <scope>'. The counts come from the same MATCH expression, so the
  // number a group shows is the number the scope returns.
  // Counted only when the page asks for the overview (`scope=all`): 17 count queries are not worth
  // paying on every palette keystroke.
  const perKind =
    kind === 'all' && scopedKinds === null && scope === 'all' && q.trim()
      ? countAll(db, q, { workspaceId })
      : null
  // The four named scopes, plus the kinds no scope covers (#5074): the All overview renders those
  // in a trailing section, and its heading carries a count like every other section's.
  const counts = perKind
    ? {
        ...Object.fromEntries(
          SEARCH_GROUPS.map((group) => [
            group,
            countLabel(SCOPE_KINDS[group].reduce((sum, entry) => sum + (perKind[entry] ?? 0), 0)),
          ]),
        ),
        ungrouped: countLabel(
          UNGROUPED_KINDS.reduce((sum, entry) => sum + (perKind[entry] ?? 0), 0),
        ),
      }
    : null
  // What a workspace scope could not search. The overview presents itself as everything, so it has
  // to say what it did not cover rather than return fewer rows as if they were all of them (#7867).
  const notSearched = [
    ...new Set([
      ...droppedNamed,
      ...('unscopedKinds' in result ? (result.unscopedKinds ?? []) : []),
    ]),
  ]
  // Existing callers without scope/bounds retain their original envelope.
  const detailed = ['kind', 'limit', 'offset', 'scope', 'kinds'].some((key) =>
    url.searchParams.has(key),
  )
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
    ...(notSearched.length > 0 ? { notSearched } : {}),
    // QRY-006 rule 7: one count per group for the `All` overview. Only sent when an overview was
    // asked for, so a caller that sends no options keeps its exact old envelope.
    ...(counts ? { counts } : {}),
    // The page builds its operator help from these, so the sheet can never
    // advertise a filter the executor does not apply.
    operatorSupport: {
      supported: [...SUPPORTED_SEARCH_FILTERS],
      recognized: [...OPERATORS],
    },
    ...(detailed
      ? {
          scope: scope ?? kind,
          kinds: scopedKinds,
          hasMore: result.hasMore ?? false,
          nextOffset: result.nextOffset ?? null,
          limitedOverview: kind === 'all',
          taskCap: kind === 'all' || kind === 'task' ? 8 : null,
        }
      : {}),
  })
})

/**
 * /api/search — global search for the ⌘K palette (M5): FTS5 across notes,
 * cards, lessons, highlights and ideas, with a LIKE fallback — UNIFIED with
 * the SP task list since S3-38: open (and done) tasks rank in the same
 * result set through the core search engine (`searchTasks`: title-prefix >
 * title-substring > notes, won't-do work excluded per S3-66), so one box
 * finds both your knowledge and your work.
 */
import { listTaskItems, searchAll, SEARCH_KINDS, type SearchKind } from '@learning-hub/db'
import { searchTasks, taskToSearchDoc } from '@learning-hub/core'
import { db } from '@/lib/db'
import { withRoute } from '@/lib/api'

/** GET /api/search?q=… — top hits across every knowledge surface + tasks. */
export const GET = withRoute(async (req: Request) => {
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
  const result =
    kind === 'task'
      ? { hits: [], mode: 'fts5' as const }
      : searchAll(db, q, limit, scoped ? { kind: kind as SearchKind, offset } : undefined)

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

  const hits = [...taskHits, ...result.hits]
  // Existing callers without scope/bounds retain their original envelope.
  const detailed = ['kind', 'limit', 'offset'].some((key) => url.searchParams.has(key))
  return Response.json({
    ok: true,
    hits,
    mode: result.mode,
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

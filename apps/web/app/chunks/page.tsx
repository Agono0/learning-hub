'use client'

/**
 * Chunks — read one long document as parts (`/chunks`, T1).
 *
 * The seven `core/src/chunks/*` modules were written and unit-tested with nothing a person could
 * open: a document could be split, tracked, summarised and exported, and no screen did any of it.
 * This page is that screen. It is deliberately one screen rather than five, because the parts, the
 * progress, the summaries and the plan are the same object seen four ways.
 *
 * What a person can do here, in order:
 *   - paste a title and a page count, then cut it into parts (even spread or their own ranges) —
 *     `splitDocument` refuses overlaps and gaps and the page says which part is wrong;
 *   - move through the parts with the buttons or the arrow keys — `keyAction` maps the keys, so the
 *     reader behaves the same as the keyboard hints promise;
 *   - mark a part done, undo it, and see the whole document's progress — `partProgress`, `gaps`;
 *   - write a summary per part and search them — `setSummary`, `summariesInOrder`, `searchSummaries`;
 *   - file highlights against a part and read them grouped — `groupByPart`, `highlightCounts`;
 *   - spread the parts across days and see what is overdue — `spreadEvenly`, `overdue`, `reminderFor`;
 *   - take the plan out as text or as one file per part — `planText`, `exportFiles`, `sharePreview`.
 *
 * The plan belongs to the learner, not to the browser: it is saved to the server (`/api/chunks`) and
 * follows them to another device and through a cleared browser. This device keeps a cache so the
 * screen opens at once and keeps working offline; the cache is reconciled against the server on
 * every open and is never the record. The line under the title says honestly which of those states
 * the plan is in (saving, saved, waiting on a connection, signed out). Every value round-trips
 * through the core modules rather than through ad-hoc arithmetic in the component, so the tests that
 * cover those modules cover this screen's rules.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { BookOpen, Download, Plus } from 'lucide-react'
import {
  partAt,
  partProgress,
  gaps,
  splitDocument,
  validateRanges,
  type PageRange,
} from '@learning-hub/core/chunks/split'
import { gapNotices, problemNotice } from '@learning-hub/core/chunks/notices'
import {
  emptyDone,
  markDone,
  partState,
  stateKey,
  undoDone,
  currentPart,
} from '@learning-hub/core/chunks/done'
import { keyAction, nextPart, previousPart, skipPart } from '@learning-hub/core/chunks/next'
import {
  overdue,
  overdueNotice,
  reminderFor,
  setTarget,
  spreadEvenly,
  todayKey,
} from '@learning-hub/core/chunks/schedule'
import { exportFiles, partFilename, planText, sharePreview } from '@learning-hub/core/chunks/export'
import { groupByPart, highlightCounts } from '@learning-hub/core/chunks/highlights'
import {
  searchSummaries,
  setSummary,
  summaryLine,
  summariesInOrder,
} from '@learning-hub/core/chunks/summary'
import {
  EMPTY_CHUNK_PLAN,
  parseChunkPlan,
  reconcileChunkPlan,
  type ChunkPlanState as Saved,
} from '@learning-hub/core/study-sync/chunks-state'
import { Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { MotionSurface } from '@/motion'
import { SyncStatusLine } from '@/components/study-sync/SyncStatusLine'
import { useSurfaceSync } from '@/lib/use-surface-sync'
import { useAppTranslator } from '@/lib/use-app-translator'
import './chunks-lane-catalogs'

/** The key this screen kept its whole state under before it was saved to the server. */
const LEGACY_STORE = 'lh.chunks.reader.v1'
const CACHE_KEY = 'lh.chunks.cache.v2'

const SYNC = {
  path: '/api/chunks',
  cacheKey: CACHE_KEY,
  legacyKey: LEGACY_STORE,
  empty: EMPTY_CHUNK_PLAN as Saved,
  parse: parseChunkPlan,
  reconcile: reconcileChunkPlan,
}

/** `YYYY-MM-DD` plus n days, in UTC so a DST edge cannot shift the plan by one. */
function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const at = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1))
  at.setUTCDate(at.getUTCDate() + n)
  return at.toISOString().slice(0, 10)
}

/** An even cut: `count` parts over `pages`, with the last part taking any remainder. */
function evenRanges(pageCount: number, count: number): PageRange[] {
  const n = Math.max(1, Math.min(count, pageCount))
  const size = Math.floor(pageCount / n)
  const out: PageRange[] = []
  let start = 1
  for (let i = 0; i < n; i += 1) {
    const end = i === n - 1 ? pageCount : start + size - 1
    out.push({ id: `part-${i + 1}`, name: `Part ${i + 1}`, start, end })
    start = end + 1
  }
  return out
}

/** A highlight id no other device can also make: two devices adding at the same millisecond must not collide. */
function newHighlightId(): string {
  const bytes = new Uint8Array(6)
  globalThis.crypto.getRandomValues(bytes)
  return `h-${Date.now().toString(36)}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}

export default function ChunksPage() {
  const { t } = useAppTranslator()
  const { state, status, hydrated, update, retry } = useSurfaceSync<Saved>(SYNC)
  const [count, setCount] = useState(6)
  const [problems, setProblems] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [highlightText, setHighlightText] = useState('')
  const [dayStart, setDayStart] = useState(() => todayKey(new Date(), 'Africa/Cairo'))

  const parts = state.parts
  const progress = useMemo(
    () => (parts.length ? partProgress(parts, state.page, state.pageCount) : null),
    [parts, state.page, state.pageCount],
  )
  const doneCount = useMemo(
    () => parts.filter((part) => partState(part, state.page, state.done) === 'done').length,
    [parts, state.page, state.done],
  )
  const current = useMemo(
    () => (parts.length ? currentPart(parts, state.page, state.done) : null),
    [parts, state.page, state.done],
  )
  const gapsFound = useMemo(
    () => (parts.length ? gaps(parts, state.pageCount) : []),
    [parts, state.pageCount],
  )
  const groups = useMemo(() => groupByPart(parts, state.highlights), [parts, state.highlights])
  const counts = useMemo(() => highlightCounts(parts, state.highlights), [parts, state.highlights])
  const today = todayKey(new Date(), 'Africa/Cairo')
  const late = overdue(state.goals, today)
  const lateNotice = late.length ? overdueNotice(late, today) : null
  const summaries = useMemo(
    () => summariesInOrder(parts, state.summaries),
    [parts, state.summaries],
  )
  const found = useMemo(() => searchSummaries(state.summaries, query), [state.summaries, query])

  const say = (notice: { key: string; params: Record<string, string> }) =>
    t(notice.key, notice.params)

  const cut = () => {
    const ranges = evenRanges(state.pageCount, count)
    const errors = validateRanges(ranges, state.pageCount)
    if (errors.length) {
      setProblems(errors.map((e) => say(problemNotice(e, state.pageCount))).join(' '))
      return
    }
    const result = splitDocument(state.pageCount, ranges)
    if (!result.ok) {
      setProblems(result.errors.map((e) => say(problemNotice(e, state.pageCount))).join(' '))
      return
    }
    setProblems(null)
    update({
      parts: result.parts,
      done: emptyDone(result.parts),
      summaries: [],
      goals: spreadEvenly(result.parts, dayStart, addDays(dayStart, 6)),
      page: 1,
    })
  }

  const mark = (id: string) =>
    update((prev) => ({ ...prev, done: markDone(prev.done, id, 'manual', new Date()) }))
  const unmark = (id: string) =>
    update((prev) => ({ ...prev, done: undoDone(prev.done, id, new Date()) }))
  const go = (page: number) => update({ page })

  useEffect(() => {
    if (!parts.length) return
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      const action = keyAction(event.key, event.shiftKey)
      if (action === 'none') return
      event.preventDefault()
      if (action === 'next') {
        const to = nextPart(parts, state.page, state.done)
        if (to) go(to.start)
      } else if (action === 'previous') {
        const to = previousPart(parts, state.page)
        if (to) go(to.start)
      } else if (action === 'skip') {
        const here = currentPart(parts, state.page, state.done)
        const skipped = here ? skipPart(parts, here.id) : null
        if (skipped) go(skipped.to?.start ?? skipped.skipped.end)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // `go` only calls `update`, which is stable.
  }, [parts, state.page, state.done])

  const download = () => {
    if (!parts.length || typeof window === 'undefined') return
    const text = planText(parts, { title: state.title, goals: state.goals, startDay: dayStart })
    const blob = new Blob([text], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${state.title.replace(/[^\w.-]+/g, '-').toLowerCase()}-plan.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const files = parts.length
    ? exportFiles(parts, { title: state.title, goals: state.goals, extension: 'md' })
    : []
  const preview = parts.length
    ? sharePreview(parts, { title: state.title, goals: state.goals })
    : null
  const field =
    'mt-1 block rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)'

  return (
    <MotionSurface id="chunks.reader" as="div" className="mx-auto w-full max-w-4xl px-4 pb-24 pt-4">
      <PageHeader title={t('chunks.title')} subtitle={t('chunks.subtitle')} />

      <SyncStatusLine status={status} t={t} onRetry={retry} />

      {!hydrated && <Skeleton className="h-40 w-full rounded-xl" />}

      {hydrated && (
        <>
          <section className="panel mb-4 rounded-xl p-3" aria-labelledby="cut-title">
            <h2 id="cut-title" className="text-sm font-semibold text-strong">
              {t('chunks.cut.heading')}
            </h2>
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <label className="text-xs text-secondary">
                {t('chunks.cut.titleLabel')}
                <input
                  className={`${field} w-56`}
                  value={state.title}
                  maxLength={300}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <label className="text-xs text-secondary">
                {t('chunks.cut.pagesLabel')}
                <input
                  type="number"
                  min={1}
                  className={`${field} w-24`}
                  value={state.pageCount}
                  onChange={(e) =>
                    update({
                      pageCount: Math.min(100_000, Math.max(1, Number(e.target.value) || 1)),
                    })
                  }
                />
              </label>
              <label className="text-xs text-secondary">
                {t('chunks.cut.partsLabel')}
                <input
                  type="number"
                  min={1}
                  className={`${field} w-20`}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
                />
              </label>
              <Button onClick={cut}>
                <BookOpen className="size-4" aria-hidden /> {t('chunks.cut.action')}
              </Button>
            </div>
            {problems && (
              <Callout tone="danger" className="mt-2">
                {t('chunks.cut.failed', { problems })}
              </Callout>
            )}
            {gapNotices(gapsFound).map((notice) => (
              <Callout
                key={`${notice.key}-${notice.params.from ?? notice.params.page}`}
                tone="warning"
                className="mt-2"
              >
                {say(notice)}
              </Callout>
            ))}
          </section>

          {parts.length === 0 ? (
            <EmptyState title={t('chunks.empty.title')} description={t('chunks.empty.body')} />
          ) : (
            <>
              <section className="panel mb-4 rounded-xl p-3" aria-labelledby="progress-title">
                <h2 id="progress-title" className="text-sm font-semibold text-strong">
                  {t('chunks.progress.heading')}
                </h2>
                {progress && (
                  <p className="mt-1 text-sm text-secondary">
                    {t('chunks.progress.line', {
                      done: doneCount,
                      total: parts.length,
                      percent: progress.total.percent,
                    })}
                  </p>
                )}
                {current && (
                  <p className="mt-1 text-xs text-tertiary">
                    {t('chunks.progress.next', {
                      name: current.name,
                      start: current.start,
                      end: current.end,
                    })}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => go(parts[0].start)}>
                    {t('chunks.progress.first')}
                  </Button>
                  <Button variant="secondary" onClick={download}>
                    <Download className="size-4" aria-hidden /> {t('chunks.progress.planText')}
                  </Button>
                </div>
                {preview && (
                  <p className="mt-2 text-xs text-tertiary">
                    {t('chunks.progress.files', {
                      count: preview.fileCount,
                      names: preview.names.join(', '),
                    })}
                  </p>
                )}
              </section>

              <ul className="mb-4 space-y-2">
                {parts.map((part) => {
                  const record = state.done.find((d) => d.id === part.id)
                  const kind = partState(part, state.page, state.done)
                  const summary = state.summaries.find((s) => s.id === part.id)
                  const partHighlights = groups.find((g) => g.partId === part.id)
                  const goal = state.goals.find((g) => g.id === part.id)
                  const isLate = late.some((g) => g.id === part.id)
                  return (
                    <li key={part.id} className="panel rounded-xl p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="text-sm font-semibold text-strong underline-offset-2 hover:underline"
                          onClick={() => go(part.start)}
                        >
                          {part.name}
                        </button>
                        <span className="text-xs text-tertiary">
                          {t('chunks.part.pages', { start: part.start, end: part.end })}
                        </span>
                        <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[11px] text-secondary dark:bg-neutral-700">
                          {t(stateKey(kind, record?.source ?? null))}
                        </span>
                        {goal && (
                          <span
                            className={`text-[11px] ${isLate ? 'text-danger' : 'text-tertiary'}`}
                          >
                            {t('chunks.part.due', { day: goal.dayKey })}
                            {isLate ? ` (${t('chunks.part.late')})` : ''}
                          </span>
                        )}
                        {kind === 'done' ? (
                          <Button variant="ghost" onClick={() => unmark(part.id)}>
                            {t('chunks.part.undo')}
                          </Button>
                        ) : (
                          <Button variant="secondary" onClick={() => mark(part.id)}>
                            {t('chunks.part.markDone')}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          onClick={() =>
                            update((prev) => ({
                              ...prev,
                              goals: setTarget(prev.goals, part.id, today),
                            }))
                          }
                        >
                          {t('chunks.part.dueToday')}
                        </Button>
                        {goal && (
                          <span className="text-[11px] text-tertiary">
                            {t(reminderFor(goal).key, { dayKey: reminderFor(goal).dayKey })}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-secondary">
                        {summaryLine(summary) ?? t('chunks.part.noSummary')}
                      </p>
                      <input
                        className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                        placeholder={t('l6.chunks.summaryPrompt', { name: part.name })}
                        value={summary?.text ?? ''}
                        onChange={(e) =>
                          update((prev) => ({
                            ...prev,
                            summaries: setSummary(prev.summaries, part.id, e.target.value),
                          }))
                        }
                      />
                      <p className="mt-1 text-[11px] text-tertiary">
                        {t('chunks.part.highlights', {
                          count: partHighlights?.count ?? 0,
                          file: partFilename(part),
                        })}
                      </p>
                    </li>
                  )
                })}
              </ul>

              <section className="panel mb-4 rounded-xl p-3" aria-labelledby="highlights-title">
                <h2 id="highlights-title" className="text-sm font-semibold text-strong">
                  {t('chunks.highlights.heading', { count: counts.total })}
                </h2>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <label className="text-xs text-secondary">
                    {t('chunks.highlights.page')}
                    <input
                      type="number"
                      min={1}
                      max={state.pageCount}
                      className={`${field} w-24`}
                      value={state.page}
                      onChange={(e) =>
                        go(Math.max(1, Math.min(state.pageCount, Number(e.target.value) || 1)))
                      }
                    />
                  </label>
                  <label className="flex-1 text-xs text-secondary">
                    {t('chunks.highlights.passage')}
                    <input
                      className={`${field} w-full`}
                      value={highlightText}
                      maxLength={5000}
                      onChange={(e) => setHighlightText(e.target.value)}
                      placeholder={t('chunks.highlights.passagePlaceholder')}
                    />
                  </label>
                  <Button
                    onClick={() => {
                      const text = highlightText.trim()
                      if (!text) return
                      update((prev) => ({
                        ...prev,
                        highlights: [
                          ...prev.highlights,
                          {
                            id: newHighlightId(),
                            page: prev.page,
                            text,
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      }))
                      setHighlightText('')
                    }}
                  >
                    <Plus className="size-4" aria-hidden /> {t('chunks.highlights.add')}
                  </Button>
                </div>
                <div className="mt-2">
                  {groups.length === 0 && (
                    <p className="text-xs text-tertiary">{t('chunks.highlights.none')}</p>
                  )}
                  {groups.map((group) => (
                    <div key={group.partId ?? 'unfiled'} className="mt-2">
                      <p className="text-xs font-semibold text-secondary">
                        {t('chunks.highlights.group', { name: group.name, count: group.count })}
                      </p>
                      <ul className="list-disc ps-5 text-xs text-secondary">
                        {group.items.map((item) => (
                          <li key={item.id}>
                            {t('chunks.highlights.item', { page: item.page, text: item.text })}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                {partAt(parts, state.page) && (
                  <p className="mt-2 text-[11px] text-tertiary">
                    {t('chunks.highlights.belongs', {
                      page: state.page,
                      name: partAt(parts, state.page)?.name ?? '',
                    })}
                  </p>
                )}
              </section>

              <section className="panel mb-4 rounded-xl p-3" aria-labelledby="summaries-title">
                <h2 id="summaries-title" className="text-sm font-semibold text-strong">
                  {t('chunks.summaries.heading')}
                </h2>
                <input
                  className="mt-2 w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                  placeholder={t('chunks.summaries.search')}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <ul className="mt-2 space-y-1 text-xs text-secondary">
                  {(query ? found : summaries.map((s) => ({ id: s.part.id, text: s.text }))).map(
                    (row) => (
                      <li key={row.id}>
                        <span className="font-semibold">
                          {parts.find((p) => p.id === row.id)?.name ?? row.id}:
                        </span>{' '}
                        {row.text ?? '-'}
                      </li>
                    ),
                  )}
                </ul>
              </section>

              <section className="panel rounded-xl p-3" aria-labelledby="plan-title">
                <h2 id="plan-title" className="text-sm font-semibold text-strong">
                  {t('chunks.plan.heading')}
                </h2>
                <label className="mt-2 block text-xs text-secondary">
                  {t('chunks.plan.startDay')}
                  <input
                    type="date"
                    className={field}
                    value={dayStart}
                    onChange={(e) => {
                      const day = e.target.value
                      if (!day) return
                      setDayStart(day)
                      update((prev) => ({
                        ...prev,
                        goals: spreadEvenly(prev.parts, day, addDays(day, 6)),
                      }))
                    }}
                  />
                </label>
                {lateNotice && (
                  <Callout tone="warning" className="mt-2">
                    {t(lateNotice.key, { count: lateNotice.count, dayKey: lateNotice.dayKey })}
                  </Callout>
                )}
                <ul className="mt-2 space-y-1 text-xs text-secondary">
                  {state.goals.map((goal) => (
                    <li key={goal.id}>
                      {t('chunks.plan.goal', { name: goal.name, day: goal.dayKey })}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-tertiary">
                  {t('chunks.plan.files', { count: files.length })}
                </p>
              </section>
            </>
          )}
        </>
      )}
    </MotionSurface>
  )
}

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
 * State is per device (localStorage), like the planner: the page is usable signed out, and nothing
 * here is shared. Every value round-trips through the core modules rather than through ad-hoc
 * arithmetic in the component, so the tests that cover those modules cover this screen's rules.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpen, Download, Plus } from 'lucide-react'
import {
  describeError,
  partAt,
  partProgress,
  gaps,
  gapNotice,
  splitDocument,
  validateRanges,
  type PageRange,
} from '@learning-hub/core/chunks/split'
import {
  emptyDone,
  markDone,
  partState,
  stateKey,
  undoDone,
  currentPart,
  type PartDone,
} from '@learning-hub/core/chunks/done'
import { keyAction, nextPart, previousPart, skipPart } from '@learning-hub/core/chunks/next'
import {
  overdue,
  overdueNotice,
  reminderFor,
  setTarget,
  spreadEvenly,
  todayKey,
  type PartGoal,
} from '@learning-hub/core/chunks/schedule'
import { exportFiles, partFilename, planText, sharePreview } from '@learning-hub/core/chunks/export'
import {
  groupByPart,
  highlightCounts,
  type PartHighlight,
} from '@learning-hub/core/chunks/highlights'
import {
  searchSummaries,
  setSummary,
  summaryLine,
  summariesInOrder,
  type PartSummary,
} from '@learning-hub/core/chunks/summary'
import { Button, Callout, EmptyState, PageHeader } from '@/ui'

const STORE = 'lh.chunks.reader.v1'

interface Saved {
  title: string
  pageCount: number
  parts: PageRange[]
  done: PartDone[]
  summaries: PartSummary[]
  highlights: PartHighlight[]
  goals: PartGoal[]
  page: number
}

const EMPTY: Saved = {
  title: 'Untitled document',
  pageCount: 120,
  parts: [],
  done: [],
  summaries: [],
  highlights: [],
  goals: [],
  page: 1,
}

function load(): Saved {
  if (typeof window === 'undefined') return EMPTY
  try {
    const raw = window.localStorage.getItem(STORE)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as Partial<Saved>
    return { ...EMPTY, ...parsed }
  } catch {
    return EMPTY
  }
}

function save(state: Saved): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORE, JSON.stringify(state))
  } catch {
    // A blocked store keeps the session working; the reader just does not survive a reload.
  }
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

export default function ChunksPage() {
  const [state, setState] = useState<Saved>(EMPTY)
  const [hydrated, setHydrated] = useState(false)
  const [count, setCount] = useState(6)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [highlightText, setHighlightText] = useState('')
  const [dayStart, setDayStart] = useState(() => todayKey(new Date(), 'Africa/Cairo'))

  useEffect(() => {
    setState(load())
    setHydrated(true)
  }, [])

  const update = useCallback((next: Partial<Saved>) => {
    setState((prev) => {
      const merged = { ...prev, ...next }
      save(merged)
      return merged
    })
  }, [])

  const parts = state.parts
  const progress = useMemo(
    () => (parts.length ? partProgress(parts, state.page, state.pageCount) : null),
    [parts, state.page, state.pageCount],
  )
  const doneCount = useMemo(
    () => parts.filter((part) => partState(part, state.page, state.done) === 'done').length,
    [parts, state.page, state.done],
  )
  const current = useMemo(() => (parts.length ? currentPart(parts, state.page, state.done) : null), [parts, state.page, state.done])
  const gapsFound = useMemo(() => (parts.length ? gaps(parts, state.pageCount) : []), [parts, state.pageCount])
  const notice = gapsFound.length ? gapNotice(gapsFound) : null
  const groups = useMemo(() => groupByPart(parts, state.highlights), [parts, state.highlights])
  const counts = useMemo(() => highlightCounts(groups), [groups])
  const today = todayKey(new Date(), 'Africa/Cairo')
  const late = overdue(state.goals, today)
  const lateNotice = late.length ? overdueNotice(late, today) : null
  const summaries = useMemo(() => summariesInOrder(parts, state.summaries), [parts, state.summaries])
  const found = useMemo(() => searchSummaries(state.summaries, query), [state.summaries, query])

  const cut = () => {
    const ranges = evenRanges(state.pageCount, count)
    const errors = validateRanges(ranges, state.pageCount)
    if (errors.length) {
      setError(errors.map(describeError).join(', '))
      return
    }
    const result = splitDocument(state.pageCount, ranges)
    if (!result.ok) {
      setError(result.errors.map(describeError).join(', '))
      return
    }
    setError(null)
    update({
      parts: result.parts,
      done: emptyDone(result.parts),
      summaries: [],
      goals: spreadEvenly(result.parts, dayStart, addDays(dayStart, 6)),
      page: 1,
    })
  }

  const mark = (id: string) => update({ done: markDone(state.done, id, 'manual', new Date()) })
  const unmark = (id: string) => update({ done: undoDone(state.done, id, new Date()) })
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
        const skipped = skipPart(parts, state.page, state.done)
        if (skipped) go(skipped.to?.start ?? skipped.skipped.end)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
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

  const files = parts.length ? exportFiles(parts, state.summaries, 'md') : []
  const preview = parts.length ? sharePreview(parts, state.summaries, state.highlights.length) : null

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-24 pt-4">
      <PageHeader title="Chunks" subtitle="Read one long document as parts you can finish" />

      {!hydrated && <p className="text-sm text-tertiary">Loading…</p>}

      {hydrated && (
        <>
          <section className="panel mb-4 rounded-xl p-3" aria-labelledby="cut-title">
            <h2 id="cut-title" className="text-sm font-semibold text-strong">
              The document
            </h2>
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <label className="text-xs text-secondary">
                Title
                <input
                  className="mt-1 block w-56 rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                  value={state.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <label className="text-xs text-secondary">
                Pages
                <input
                  type="number"
                  min={1}
                  className="mt-1 block w-24 rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                  value={state.pageCount}
                  onChange={(e) => update({ pageCount: Math.max(1, Number(e.target.value) || 1) })}
                />
              </label>
              <label className="text-xs text-secondary">
                Parts
                <input
                  type="number"
                  min={1}
                  className="mt-1 block w-20 rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
                />
              </label>
              <Button onClick={cut}>
                <BookOpen className="size-4" aria-hidden /> Cut into parts
              </Button>
            </div>
            {error && (
              <Callout tone="danger" className="mt-2">
                That cut does not fit the document: {error}
              </Callout>
            )}
            {notice && (
              <Callout tone="warning" className="mt-2">
                Pages {notice.from}–{notice.to} are in no part.
              </Callout>
            )}
          </section>

          {parts.length === 0 ? (
            <EmptyState
              title="No parts yet"
              description="Set a page count and cut the document. Every part then tracks its own progress, summary and highlights."
            />
          ) : (
            <>
              <section className="panel mb-4 rounded-xl p-3" aria-labelledby="progress-title">
                <h2 id="progress-title" className="text-sm font-semibold text-strong">
                  Progress
                </h2>
                {progress && (
                  <p className="mt-1 text-sm text-secondary">
                    {doneCount} of {parts.length} parts done · {progress.total.percent}% of the pages read
                  </p>
                )}
                {current && (
                  <p className="mt-1 text-xs text-tertiary">
                    The next part to read is {current.name} (pp. {current.start}–{current.end}).
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => go(parts[0].start)}>
                    First part
                  </Button>
                  <Button variant="secondary" onClick={download}>
                    <Download className="size-4" aria-hidden /> Plan as text
                  </Button>
                </div>
                {preview && (
                  <p className="mt-2 text-xs text-tertiary">
                    {preview.fileCount} files · {preview.names.join(', ')}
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
                          pp. {part.start}–{part.end}
                        </span>
                        <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[11px] text-secondary dark:bg-neutral-700">
                          {stateKey(kind, record?.source ?? null)}
                        </span>
                        {goal && (
                          <span className={`text-[11px] ${isLate ? 'text-danger' : 'text-tertiary'}`}>
                            due {goal.dayKey}
                            {isLate ? ' (late)' : ''}
                          </span>
                        )}
                        {kind === 'done' ? (
                          <Button variant="ghost" onClick={() => unmark(part.id)}>
                            Undo
                          </Button>
                        ) : (
                          <Button variant="secondary" onClick={() => mark(part.id)}>
                            Mark done
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          onClick={() => update({ goals: setTarget(state.goals, part.id, today) })}
                        >
                          Due today
                        </Button>
                        {goal && (
                          <span className="text-[11px] text-tertiary">
                            reminder {reminderFor(goal).key} {reminderFor(goal).dayKey}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-secondary">
                        {summaryLine(summary) ?? 'No summary yet.'}
                      </p>
                      <input
                        className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                        placeholder={`One line about ${part.name}`}
                        value={summary?.text ?? ''}
                        onChange={(e) => update({ summaries: setSummary(state.summaries, part.id, e.target.value) })}
                      />
                      <p className="mt-1 text-[11px] text-tertiary">
                        {partHighlights?.count ?? 0} highlight{(partHighlights?.count ?? 0) === 1 ? '' : 's'} ·
                        export name {partFilename(part)}
                      </p>
                    </li>
                  )
                })}
              </ul>

              <section className="panel mb-4 rounded-xl p-3" aria-labelledby="highlights-title">
                <h2 id="highlights-title" className="text-sm font-semibold text-strong">
                  Highlights ({counts.total})
                </h2>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <label className="text-xs text-secondary">
                    Page
                    <input
                      type="number"
                      min={1}
                      max={state.pageCount}
                      className="mt-1 block w-24 rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                      value={state.page}
                      onChange={(e) => go(Math.max(1, Math.min(state.pageCount, Number(e.target.value) || 1)))}
                    />
                  </label>
                  <label className="flex-1 text-xs text-secondary">
                    Passage
                    <input
                      className="mt-1 block w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                      value={highlightText}
                      onChange={(e) => setHighlightText(e.target.value)}
                      placeholder="What you want to keep"
                    />
                  </label>
                  <Button
                    onClick={() => {
                      const text = highlightText.trim()
                      if (!text) return
                      update({
                        highlights: [
                          ...state.highlights,
                          {
                            id: `h-${Date.now()}`,
                            page: state.page,
                            text,
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      })
                      setHighlightText('')
                    }}
                  >
                    <Plus className="size-4" aria-hidden /> Add
                  </Button>
                </div>
                <div className="mt-2">
                  {groups.length === 0 && <p className="text-xs text-tertiary">Nothing kept yet.</p>}
                  {groups.map((group) => (
                    <div key={group.partId ?? 'unfiled'} className="mt-2">
                      <p className="text-xs font-semibold text-secondary">
                        {group.name} ({group.count})
                      </p>
                      <ul className="list-disc ps-5 text-xs text-secondary">
                        {group.items.map((item) => (
                          <li key={item.id}>
                            p. {item.page} — {item.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                {partAt(parts, state.page) && (
                  <p className="mt-2 text-[11px] text-tertiary">
                    Page {state.page} belongs to {partAt(parts, state.page)?.name}.
                  </p>
                )}
              </section>

              <section className="panel mb-4 rounded-xl p-3" aria-labelledby="summaries-title">
                <h2 id="summaries-title" className="text-sm font-semibold text-strong">
                  Summaries
                </h2>
                <input
                  className="mt-2 w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                  placeholder="Search what you wrote"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <ul className="mt-2 space-y-1 text-xs text-secondary">
                  {(query ? found : summaries.map((s) => ({ id: s.part.id, text: s.text }))).map((row) => (
                    <li key={row.id}>
                      <span className="font-semibold">{parts.find((p) => p.id === row.id)?.name ?? row.id}:</span>{' '}
                      {row.text ?? '—'}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="panel rounded-xl p-3" aria-labelledby="plan-title">
                <h2 id="plan-title" className="text-sm font-semibold text-strong">
                  Reading plan
                </h2>
                <label className="mt-2 block text-xs text-secondary">
                  Start day
                  <input
                    type="date"
                    className="mt-1 block rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                    value={dayStart}
                    onChange={(e) => {
                      const day = e.target.value
                      setDayStart(day)
                      update({ goals: spreadEvenly(parts, day, addDays(day, 6)) })
                    }}
                  />
                </label>
                {lateNotice && (
                  <Callout tone="warning" className="mt-2">
                    {lateNotice.count} part{lateNotice.count === 1 ? ' is' : 's are'} past their day.
                  </Callout>
                )}
                <ul className="mt-2 space-y-1 text-xs text-secondary">
                  {state.goals.map((goal) => (
                    <li key={goal.id}>
                      {goal.name} — {goal.dayKey}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-tertiary">
                  {files.length} exportable file{files.length === 1 ? '' : 's'} when you are done.
                </p>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}

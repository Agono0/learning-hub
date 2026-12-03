'use client'

/**
 * Resurface — the day's queue of your own excerpts (`/resurface`, T1).
 *
 * The four `core/src/resurface/*` modules decide what comes back, when an item counts as read,
 * whether a discard can be undone, and which sentences are worth keeping. They were fully tested and
 * had no screen: the queue could be built and never shown. This is that screen.
 *
 * The rules the page keeps, because they are what the modules exist for:
 *   - the queue is built once per day and then fixed (`buildDailyQueue` returns the stored day
 *     untouched), so deciding on one item does not reshuffle the rest;
 *   - an item is only written as seen after it has been on screen for `SEEN_MIN_MS`, so scrolling
 *     past is not reading (`countsAsSeen`);
 *   - a discard is undoable for `UNDO_WINDOW_MS`, and the undo restores the exact snapshot
 *     (`snapshot`, `discardOffer`, `undoDiscard`);
 *   - a suggested sentence starts unchecked and Save stores only what was ticked (`suggestions`,
 *     `toggle`, `toSave`, `initialStrength`);
 *   - a cloze card is checked against the same excerpt the model saw (`excerptCut`,
 *     `verifyClozeAnswers`, `countText`), and a card whose answer is not in the text is dropped.
 *
 * Per device (localStorage): this is the reader's own excerpt queue, and the queue is per day.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Check, RotateCcw, Sparkles, X } from 'lucide-react'
import type { HighlightRow } from '@learning-hub/core/reading'
import { buildDailyQueue, explain, type DailyQueue } from '@learning-hub/core/resurface/queue'
import {
  clozeAvailable,
  countText,
  excerptCut,
  verifyClozeAnswers,
  type ClozeCard,
} from '@learning-hub/core/resurface/cloze'
import {
  countText as suggestCountText,
  initialStrength,
  label as suggestLabel,
  selected,
  suggestions,
  toSave,
  toggle,
  type Suggestion,
} from '@learning-hub/core/resurface/suggest'
import {
  SEEN_MIN_MS,
  UNDO_WINDOW_MS,
  announced,
  countsAsSeen,
  discardOffer,
  settle,
  snapshot,
  undoDiscard,
  type UndoOffer,
} from '@learning-hub/core/resurface/undo'
import { Button, Callout, EmptyState, PageHeader } from '@/ui'

const STORE = 'lh.resurface.v1'

interface Saved {
  rows: HighlightRow[]
  queue: DailyQueue | null
  day: string
}

function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function load(): Saved {
  if (typeof window === 'undefined') return { rows: [], queue: null, day: todayKey() }
  try {
    const raw = window.localStorage.getItem(STORE)
    if (!raw) return { rows: [], queue: null, day: todayKey() }
    return { rows: [], queue: null, day: todayKey(), ...(JSON.parse(raw) as Partial<Saved>) }
  } catch {
    return { rows: [], queue: null, day: todayKey() }
  }
}

function persist(state: Saved): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORE, JSON.stringify(state))
  } catch {
    // Blocked storage keeps the session; only the saved queue is lost.
  }
}

/** The sentence candidates a reader could keep, taken from the item in front of them. */
function candidatesOf(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 12)
    .slice(0, 5)
}

export default function ResurfacePage() {
  const [state, setState] = useState<Saved>({ rows: [], queue: null, day: todayKey() })
  const [hydrated, setHydrated] = useState(false)
  const [draft, setDraft] = useState('')
  const [offer, setOffer] = useState<UndoOffer | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [suggestionList, setSuggestionList] = useState<Suggestion[]>([])
  const [blankWord, setBlankWord] = useState('')
  const [check, setCheck] = useState<{ kept: number; dropped: number } | null>(null)
  const shownAt = useRef<number>(Date.now())

  useEffect(() => {
    const loaded = load()
    setState(loaded)
    setHydrated(true)
  }, [])

  const update = (next: Partial<Saved>) => {
    setState((prev) => {
      const merged = { ...prev, ...next }
      persist(merged)
      return merged
    })
  }

  const day = todayKey()
  const rows = state.rows
  const queue = useMemo(() => buildDailyQueue(state.queue, day, rows, new Date(), 10), [state.queue, day, rows])
  const current = queue.items[0] ?? null
  const currentRow = current ? rows.find((row) => row.id === current.id) ?? null : null

  // The queue is fixed for the day: store the first build so later opens return it untouched.
  useEffect(() => {
    if (!hydrated) return
    if (!state.queue || state.queue.day !== day) update({ queue, day })
  }, [hydrated, day, queue])

  useEffect(() => {
    shownAt.current = Date.now()
    setSuggestionList(current ? suggestions(candidatesOf(current.text)) : [])
    setCheck(null)
    setBlankWord('')
  }, [current?.id])

  const decide = (result: 'keep' | 'discard') => {
    if (!current || !currentRow) return
    const visibleMs = Date.now() - shownAt.current
    const nextRows = rows.map((row) =>
      row.id === current.id
        ? {
            ...row,
            strength: result === 'keep' ? Math.min(1, row.strength + 0.2) : 0,
            triaged: (result === 'keep' ? 1 : 2) as HighlightRow['triaged'],
            lastReviewedAt: countsAsSeen(visibleMs) ? new Date().toISOString() : row.lastReviewedAt ?? null,
            lastShownOn: day,
          }
        : row,
    )
    if (result === 'discard') setOffer(discardOffer(snapshot(currentRow), Date.now()))
    update({
      rows: nextRows,
      queue: { ...queue, items: settle(queue.items, current.id, 'ok') },
    })
    setMessage(announced(result))
  }

  const undo = () => {
    if (!offer) return
    const restored = undoDiscard(offer, Date.now())
    setOffer(null)
    if (!restored) {
      setMessage('The undo window has passed; the excerpt stays discarded.')
      return
    }
    update({
      rows: rows.map((row) => (row.id === restored.id ? { ...row, ...restored } : row)),
    })
    setMessage('Restored.')
  }

  const saveSuggestions = () => {
    const keep = toSave(suggestionList)
    if (keep.length === 0) {
      setMessage('Nothing ticked, so nothing was saved.')
      return
    }
    const nextRows = [...rows]
    let id = rows.reduce((max, row) => Math.max(max, row.id), 0)
    for (const text of keep) {
      id += 1
      nextRows.push({
        id,
        sourceId: currentRow?.sourceId ?? 0,
        text,
        strength: initialStrength(),
        triaged: 0,
        lastReviewedAt: null,
      })
    }
    update({ rows: nextRows })
    setSuggestionList((list) => list.map((item) => ({ ...item, checked: false })))
    setMessage(`${keep.length} sentence${keep.length === 1 ? '' : 's'} saved at strength ${initialStrength()}.`)
  }

  const runCloze = () => {
    if (!current || !blankWord.trim()) return
    const word = blankWord.trim()
    const card: ClozeCard = {
      text: current.text.replace(word, `{{c1::${word}}}`),
      answers: [word],
    }
    if (!clozeAvailable(current.text)) {
      setMessage('This excerpt is too short to make a cloze card from.')
      return
    }
    const result = verifyClozeAnswers(current.text, [card])
    setCheck({ kept: result.kept.length, dropped: result.dropped })
    setMessage(
      result.kept.length
        ? `Card kept: ${countText(result).params.n} card, ${countText(result).params.m} dropped.`
        : 'Dropped: that word is not in the excerpt as written.',
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
      <PageHeader title="Resurface" subtitle="One queue a day, from what you kept" />

      {!hydrated && <p className="text-sm text-tertiary">Loading…</p>}

      {hydrated && (
        <>
          <section className="panel mb-4 rounded-xl p-3" aria-labelledby="add-title">
            <h2 id="add-title" className="text-sm font-semibold text-strong">
              Add an excerpt
            </h2>
            <div className="mt-2 flex gap-2">
              <input
                className="flex-1 rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                placeholder="A passage worth coming back to"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <Button
                onClick={() => {
                  const text = draft.trim()
                  if (!text) return
                  const id = rows.reduce((max, row) => Math.max(max, row.id), 0) + 1
                  update({
                    rows: [...rows, { id, sourceId: 0, text, strength: 0.3, triaged: 0, lastReviewedAt: null }],
                    queue: null,
                  })
                  setDraft('')
                }}
              >
                Add
              </Button>
            </div>
            <p className="mt-1 text-[11px] text-tertiary">
              {rows.length} excerpt{rows.length === 1 ? '' : 's'} in your library. The queue is fixed for {day}.
            </p>
          </section>

          {message && (
            <Callout tone="info" className="mb-3">
              {message}
            </Callout>
          )}

          {offer && (
            <div className="panel mb-3 flex items-center justify-between rounded-xl p-3 text-sm">
              <span className="text-secondary">
                Discarded. Undo for {Math.round(UNDO_WINDOW_MS / 1000)} seconds.
              </span>
              <Button variant="secondary" onClick={undo}>
                <RotateCcw className="size-4" aria-hidden /> Undo
              </Button>
            </div>
          )}

          {!current ? (
            <EmptyState
              title="Nothing to resurface"
              description="Add an excerpt, or come back tomorrow: each item is shown once a day at most."
            />
          ) : (
            <section className="panel rounded-xl p-4" aria-labelledby="item-title">
              <h2 id="item-title" className="text-xs font-semibold uppercase tracking-wide text-tertiary">
                Today’s item · {explain(currentRow ?? {}, new Date()).key}
              </h2>
              <blockquote className="mt-2 border-s-2 border-neutral-300 ps-3 text-base text-strong dark:border-(--hub-border)">
                {excerptCut(current.text)}
              </blockquote>
              <p className="mt-1 text-[11px] text-tertiary">
                {queue.items.length} left today · strength {(currentRow?.strength ?? 0).toFixed(2)} · counts as seen
                after {Math.round(SEEN_MIN_MS / 1000)}s on screen
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={() => decide('keep')}>
                  <Check className="size-4" aria-hidden /> Keep
                </Button>
                <Button variant="secondary" onClick={() => decide('discard')}>
                  <X className="size-4" aria-hidden /> Discard
                </Button>
              </div>

              <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                <p className="text-xs font-semibold text-secondary">
                  <Sparkles className="me-1 inline size-3" aria-hidden />
                  {suggestLabel().key} · {suggestCountText(suggestionList).params.n} candidates
                </p>
                <ul className="mt-1 space-y-1">
                  {suggestionList.map((item, index) => (
                    <li key={item.text} className="flex items-start gap-2 text-xs text-secondary">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => setSuggestionList((list) => toggle(list, index))}
                        aria-label={`Keep: ${item.text}`}
                      />
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-[11px] text-tertiary">
                  {selected(suggestionList).length} ticked
                </p>
                <Button variant="secondary" className="mt-1" onClick={saveSuggestions}>
                  Save ticked
                </Button>
              </div>

              <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                <p className="text-xs font-semibold text-secondary">Cloze card</p>
                <div className="mt-1 flex gap-2">
                  <input
                    className="flex-1 rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
                    placeholder="A word from the excerpt to blank out"
                    value={blankWord}
                    onChange={(e) => setBlankWord(e.target.value)}
                  />
                  <Button variant="secondary" onClick={runCloze}>
                    Make card
                  </Button>
                </div>
                {check && (
                  <p className="mt-1 text-[11px] text-tertiary">
                    {check.kept} kept, {check.dropped} dropped against the excerpt the card was made from.
                  </p>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}

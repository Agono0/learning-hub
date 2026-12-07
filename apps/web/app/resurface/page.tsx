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
 * The excerpts and the day's queue belong to the learner, not to the browser: they are saved to the
 * server (`/api/resurface`) and follow the learner to another device and through a cleared browser.
 * This device keeps a cache so the screen opens at once and keeps working offline; it is reconciled
 * against the server on every open and is never the record. The line under the title says honestly
 * which state the queue is in (saving, saved, waiting on a connection, signed out). Because the
 * queue is fixed for the day, an item decided on one device is gone from the other's queue too.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Check, RotateCcw, Sparkles, X } from 'lucide-react'
import { triageUpdate } from '@learning-hub/core/reading'
import { buildDailyQueue, explain } from '@learning-hub/core/resurface/queue'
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
import {
  EMPTY_RESURFACE,
  parseResurface,
  reconcileResurface,
  type ResurfaceState as Saved,
} from '@learning-hub/core/study-sync/resurface-state'
import { Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { MotionSurface } from '@/motion'
import { SyncStatusLine } from '@/components/study-sync/SyncStatusLine'
import { useSurfaceSync } from '@/lib/use-surface-sync'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { useDirectionParam } from '@/lib/direction-preview'
import { ResurfaceDirections } from '@/components/reading/ResurfaceDirections'
import './resurface-lane-catalogs'

/** The key this screen kept its state under before it was saved to the server. */
const LEGACY_STORE = 'lh.resurface.v1'
const CACHE_KEY = 'lh.resurface.cache.v2'

const SYNC = {
  path: '/api/resurface',
  cacheKey: CACHE_KEY,
  legacyKey: LEGACY_STORE,
  empty: EMPTY_RESURFACE as Saved,
  parse: parseResurface,
  reconcile: reconcileResurface,
}

function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * An excerpt id two devices cannot both pick. The old "highest id plus one" gave a phone and a
 * laptop the same next id, and the later save would have replaced the other's excerpt.
 */
function newRowId(taken: ReadonlySet<number>): number {
  for (;;) {
    const id = Date.now() * 1000 + Math.floor(Math.random() * 1000)
    if (!taken.has(id)) return id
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

/**
 * A button whose label grows (Extra large text, a longer Arabic word) may wrap its own text and may
 * not be wider than the row. `.btn*` sets `white-space: nowrap` below 768px in unlayered CSS, which
 * beats any normal utility, hence the important modifier.
 */
const WRAP_LABEL = 'max-w-full whitespace-normal! text-start'

export default function ResurfacePage() {
  const { t } = useAppTranslator()
  const locale = useStoredSetting<string>('language.locale')
  const { state, status, hydrated, update, retry } = useSurfaceSync<Saved>(SYNC)
  const [draft, setDraft] = useState('')
  const [offer, setOffer] = useState<UndoOffer | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [suggestionList, setSuggestionList] = useState<Suggestion[]>([])
  const [blankWord, setBlankWord] = useState('')
  const [check, setCheck] = useState<{ kept: number; dropped: number } | null>(null)
  const shownAt = useRef<number>(Date.now())

  const day = todayKey()
  const rows = state.rows
  const queue = useMemo(
    () => buildDailyQueue(state.queue, day, rows, new Date(), 10),
    [state.queue, day, rows],
  )
  const current = queue.items[0] ?? null
  const currentRow = current ? (rows.find((row) => row.id === current.id) ?? null) : null
  /**
   * The strength to print, or null when the row records no review. A brand-new excerpt starts at a
   * default (`addExcerpt` writes 0.3) and a kept one only carries a rule's nudge, so neither is a
   * measurement: printing one to two decimals presents a default as a reading, which is what the
   * count line used to do (#2370).
   */
  const measuredStrength =
    currentRow && currentRow.lastReviewedAt && Number.isFinite(currentRow.strength)
      ? currentRow.strength
      : null

  // The queue is fixed for the day: store the first build so later opens return it untouched. Not
  // before the server has answered: another device may already have built today's queue, and two
  // builds of the same day would each keep a different set of items.
  const heard = status.kind !== 'loading' && status.kind !== 'checking'
  useEffect(() => {
    if (!hydrated || !heard) return
    if (!state.queue || state.queue.day !== day) update({ queue })
    // `update` is stable; `queue` is derived from the state and day it is compared to.
  }, [hydrated, heard, day, queue])

  useEffect(() => {
    shownAt.current = Date.now()
    setSuggestionList(current ? suggestions(candidatesOf(current.text)) : [])
    setCheck(null)
    setBlankWord('')
  }, [current?.id])

  const decide = (result: 'keep' | 'discard') => {
    if (!current || !currentRow) return
    const visibleMs = Date.now() - shownAt.current
    // The strength and triage change is the domain rule in `triageUpdate`, the same one the library's
    // triage buttons write. The page used to invent its own delta here (+0.2 on keep, 0 on discard),
    // so the number it then printed was the page's guess and not the row's stored value (#2370).
    const decision = triageUpdate(currentRow, result, new Date())
    const nextRows = rows.map((row) =>
      row.id === current.id
        ? {
            ...row,
            strength: decision.strength,
            triaged: decision.triaged,
            lastReviewedAt: countsAsSeen(visibleMs)
              ? decision.lastReviewedAt
              : (row.lastReviewedAt ?? null),
            lastShownOn: day,
          }
        : row,
    )
    if (result === 'discard') setOffer(discardOffer(snapshot(currentRow), Date.now()))
    update({
      rows: nextRows,
      queue: { ...queue, items: settle(queue.items, current.id, 'ok') },
    })
    setMessage(t(announced(result)))
  }

  /** One excerpt added by hand, with the same initial strength the engine gives a new row. */
  const addExcerpt = (text: string) => {
    const id = newRowId(new Set(rows.map((row) => row.id)))
    update({
      rows: [
        ...rows,
        { id, sourceId: 0, text, strength: initialStrength(), triaged: 0, lastReviewedAt: null },
      ],
      queue: null,
    })
  }

  const undo = () => {
    if (!offer) return
    const restored = undoDiscard(offer, Date.now())
    setOffer(null)
    if (!restored) {
      setMessage(t('resurface.undo.expired'))
      return
    }
    update({
      rows: rows.map((row) => (row.id === restored.id ? { ...row, ...restored } : row)),
    })
    setMessage(t('resurface.undo.restored'))
  }

  // One value for the count line and for the button, so the two cannot disagree: at zero ticked the
  // line says what to do and the button cannot be pressed. Before this the card offered "Save ticked"
  // beside "0 ticked", an action that could not succeed and did not say why (issue #2971).
  const tickedCount = selected(suggestionList).length

  const saveSuggestions = () => {
    const keep = toSave(suggestionList)
    if (keep.length === 0) {
      setMessage(t('resurface.suggest.nothing'))
      return
    }
    const nextRows = [...rows]
    const taken = new Set(rows.map((row) => row.id))
    for (const text of keep) {
      const id = newRowId(taken)
      taken.add(id)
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
    setMessage(t('resurface.suggest.saved', { count: keep.length, strength: initialStrength() }))
  }

  const runCloze = () => {
    if (!current || !blankWord.trim()) return
    const word = blankWord.trim()
    const card: ClozeCard = {
      text: current.text.replace(word, `{{c1::${word}}}`),
      answers: [word],
    }
    if (!clozeAvailable(current.text)) {
      setMessage(t('resurface.cloze.tooShort'))
      return
    }
    const result = verifyClozeAnswers(current.text, [card])
    setCheck({ kept: result.kept.length, dropped: result.dropped })
    setMessage(
      result.kept.length
        ? t(countText(result).key, countText(result).params)
        : t('resurface.cloze.dropped'),
    )
  }

  const field =
    'rounded-lg border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)'
  const why = current ? explain(currentRow ?? {}, new Date()) : null

  // `?direction=a|b|c` renders a redesign direction in place of the shipped body.
  const direction = useDirectionParam()
  if (direction) {
    const decidedToday = Math.max(
      0,
      (state.queue?.items.length ?? queue.items.length) - queue.items.length,
    )
    return (
      <ResurfaceDirections
        variant={direction}
        lang={locale === 'ar' ? 'ar' : 'en'}
        items={queue.items.map((item) => ({
          id: item.id,
          text: item.text,
          lastReviewedAt: rows.find((row) => row.id === item.id)?.lastReviewedAt ?? null,
        }))}
        decided={decidedToday}
        onDecide={decide}
        onAdd={addExcerpt}
        libraryCount={rows.length}
        suggestions={suggestionList.map((item) => item.text)}
      />
    )
  }

  return (
    <MotionSurface
      id="resurface.queue"
      as="div"
      className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4"
    >
      <PageHeader title={t('resurface.title')} subtitle={t('resurface.subtitle')} />

      <SyncStatusLine status={status} t={t} onRetry={retry} />

      {!hydrated && <Skeleton className="h-40 w-full rounded-xl" />}

      {hydrated && (
        <>
          <section className="panel mb-4 rounded-xl p-3" aria-labelledby="add-title">
            <h2 id="add-title" className="text-sm font-semibold text-strong">
              {t('resurface.add.heading')}
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                // Full width on a phone, side by side with the button from `sm` up. At `basis-40`
                // the field was about 160px at 390 and clipped the placeholder mid-word, with no
                // ellipsis to show it had (#2970); the copy fits once the field has the row.
                className={`${field} min-w-0 flex-1 basis-full sm:basis-40`}
                placeholder={t('resurface.add.placeholder')}
                value={draft}
                maxLength={10_000}
                onChange={(e) => setDraft(e.target.value)}
              />
              <Button
                className={WRAP_LABEL}
                onClick={() => {
                  const text = draft.trim()
                  if (!text) return
                  addExcerpt(text)
                  setDraft('')
                }}
              >
                {t('resurface.add.action')}
              </Button>
            </div>
            <p className="mt-1 text-11 text-tertiary">
              {t('resurface.add.library', { count: rows.length, day })}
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
                {t('resurface.undo.offer', { seconds: Math.round(UNDO_WINDOW_MS / 1000) })}
              </span>
              <Button variant="secondary" onClick={undo}>
                <RotateCcw className="size-4" aria-hidden /> {t('resurface.undo.action')}
              </Button>
            </div>
          )}

          {!current ? (
            // The day's structure stays when the queue is empty: the card frame, the queue line
            // with its count, and the empty sentence inside the frame. The old empty branch
            // replaced all three with a bare box exactly when a new reader needs to see that a
            // queue exists (#2371). `state.queue === null` is a queue that was never built, which
            // is not the same as one that was built and finished; the count line is only true for
            // the second.
            <section className="panel rounded-xl p-4" aria-label={t('resurface.title')}>
              {state.queue === null ? null : (
                <p className="text-11 text-tertiary">
                  {t('l7d.resurface.itemLineUnmeasured', {
                    left: 0,
                    seconds: Math.round(SEEN_MIN_MS / 1000),
                  })}
                </p>
              )}
              <EmptyState
                title={t('l7d.resurface.empty')}
                description={t('resurface.empty.body')}
              />
            </section>
          ) : (
            <section className="panel rounded-xl p-4" aria-labelledby="item-title">
              <h2
                id="item-title"
                className="text-xs font-semibold uppercase tracking-wide text-tertiary"
              >
                {t('resurface.item.heading', { why: why ? t(why.key, why.params) : '' })}
              </h2>
              <blockquote className="mt-2 border-s-2 border-neutral-300 ps-3 text-base text-strong dark:border-(--hub-border)">
                {excerptCut(current.text)}
              </blockquote>
              <p className="mt-1 text-11 text-tertiary">
                {measuredStrength === null
                  ? t('l7d.resurface.itemLineUnmeasured', {
                      left: queue.items.length,
                      seconds: Math.round(SEEN_MIN_MS / 1000),
                    })
                  : t('resurface.item.line', {
                      left: queue.items.length,
                      strength: measuredStrength.toFixed(2),
                      seconds: Math.round(SEEN_MIN_MS / 1000),
                    })}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={() => decide('keep')}>
                  <Check className="size-4" aria-hidden /> {t('resurface.keep')}
                </Button>
                <Button variant="secondary" onClick={() => decide('discard')}>
                  <X className="size-4" aria-hidden /> {t('resurface.discard')}
                </Button>
              </div>

              <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                <p className="text-xs font-semibold text-secondary">
                  <Sparkles className="me-1 inline size-3" aria-hidden />
                  {t('resurface.suggest.label', {
                    label: t(suggestLabel().key),
                    count: t(
                      suggestCountText(suggestionList).key,
                      suggestCountText(suggestionList).params,
                    ),
                  })}
                </p>
                <ul className="mt-1 space-y-1">
                  {suggestionList.map((item, index) => (
                    <li key={item.text} className="flex items-start gap-2 text-xs text-secondary">
                      <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => setSuggestionList((list) => toggle(list, index))}
                          aria-label={t('resurface.suggest.keep', { text: item.text })}
                        />
                      </label>
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-11 text-tertiary">
                  {tickedCount === 0
                    ? t('resurface.suggest.none')
                    : t('resurface.suggest.ticked', { count: tickedCount })}
                </p>
                <Button
                  variant="secondary"
                  className="mt-1"
                  onClick={saveSuggestions}
                  disabled={tickedCount === 0}
                >
                  {t('resurface.suggest.save')}
                </Button>
              </div>

              <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                <p className="text-xs font-semibold text-secondary">
                  {t('resurface.cloze.heading')}
                </p>
                <div className="mt-1 flex flex-wrap gap-2">
                  <input
                    className={`${field} min-w-0 flex-1 basis-40`}
                    placeholder={t('resurface.cloze.placeholder')}
                    value={blankWord}
                    onChange={(e) => setBlankWord(e.target.value)}
                  />
                  <Button variant="secondary" className={WRAP_LABEL} onClick={runCloze}>
                    {t('resurface.cloze.make')}
                  </Button>
                </div>
                {check && (
                  <p className="mt-1 text-11 text-tertiary">
                    {t('resurface.cloze.check', { kept: check.kept, dropped: check.dropped })}
                  </p>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </MotionSurface>
  )
}

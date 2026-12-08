'use client'

/**
 * Card schedule (spec 10.68 FGT-001/003, spec 10.51 RSC-001): pick a deck, then forget a card or set
 * the day it is next due. Both actions open a panel that asks the server for the preview first, says
 * what changes and what stays, and only then runs. After a run the strip at the top offers Undo, which
 * the server refuses if the card was reviewed in the meantime.
 *
 * The list, the panel and the undo strip are plain components that take their data as props, so they
 * render the same on the server, in the render harness and in the browser. Only `CardScheduleStudio`
 * talks to the API.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { type createTranslator } from '@learning-hub/core/i18n/index'
import type { ScheduleFields } from '@learning-hub/core/cards/schedule-actions'
import { Button } from '@/ui/Button'
import { Badge, Callout, EmptyState } from '@/ui/Feedback'
import { SelectField, TextField } from '@/ui/Field'
import { Modal } from '@/ui/Modal'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './cards-lane-catalogs'

type Translate = ReturnType<typeof createTranslator>['t']

export interface ScheduleCard {
  id: number
  preview: string
  state: number
  reps: number
  due: string
}

export interface ScheduleUndo {
  cardId: number
  message: string
  before: ScheduleFields
  after: ScheduleFields
}

export type PanelPreview =
  | { kind: 'forget'; reps: number; lapses: number }
  | {
      kind: 'setDue'
      day: string
      oldDue: string
      newDue: string
      shiftDays: number
      pulledForward: boolean
    }

/** The first line of a card's text, whatever its format, cut short for a row. */
export function schedulePreview(content: unknown): string {
  const record = (content ?? {}) as Record<string, unknown>
  const inner = (record.basic ?? record.cloze ?? record.mcq ?? record.typein ?? record) as Record<
    string,
    unknown
  >
  const text = inner.front ?? inner.text ?? inner.prompt ?? inner.question ?? ''
  return String(text).replace(/\s+/g, ' ').trim().slice(0, 140)
}

const dateText = (iso: string, locale: string, offsetMinutes: number): string => {
  const shifted = new Date(Date.parse(iso) - offsetMinutes * 60_000)
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(shifted)
}

export function CardScheduleList({
  cards,
  t,
  locale,
  offsetMinutes,
  onSetDue,
  onForget,
}: {
  cards: ScheduleCard[]
  t: Translate
  locale: string
  offsetMinutes: number
  onSetDue: (card: ScheduleCard) => void
  onForget: (card: ScheduleCard) => void
}): React.ReactElement {
  return (
    <ul className="divide-y divide-neutral-200 rounded-[20px] border border-neutral-200 dark:divide-(--hub-border) dark:border-(--hub-border)">
      {cards.map((card) => (
        <li key={card.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <div className="min-w-0 flex-1 basis-56">
            <p dir="auto" className="line-clamp-2 break-words text-sm text-strong">
              {card.preview || '\u2014'}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-secondary">
              <Badge tone={card.state === 0 ? 'neutral' : 'cyan'}>
                {t(`l6c.cs.state.${card.state}`)}
              </Badge>
              <span>{t('l6c.cs.reps', { count: card.reps })}</span>
              {card.state !== 0 && (
                <span>{t('l6c.cs.due', { date: dateText(card.due, locale, offsetMinutes) })}</span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              disabled={card.state === 0}
              onClick={() => onSetDue(card)}
              aria-label={`${t('l6c.cs.setDue')}: ${card.preview.slice(0, 40)}`}
            >
              {t('l6c.cs.setDue')}
            </Button>
            <Button
              variant="ghost"
              disabled={card.state === 0 && card.reps === 0}
              onClick={() => onForget(card)}
              aria-label={`${t('l6c.cs.forget')}: ${card.preview.slice(0, 40)}`}
            >
              {t('l6c.cs.forget')}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** What the panel says once the server has answered the preview. */
export function PreviewBody({
  preview,
  t,
  locale,
  offsetMinutes,
}: {
  preview: PanelPreview
  t: Translate
  locale: string
  offsetMinutes: number
}): React.ReactElement {
  if (preview.kind === 'forget') {
    return (
      <div className="space-y-2 text-sm">
        <Callout tone="warning">{t('l6c.cs.forget.lost', preview)}</Callout>
        <p className="text-secondary">{t('l6c.cs.forget.keeps')}</p>
      </div>
    )
  }
  const text = {
    from: dateText(preview.oldDue, locale, offsetMinutes),
    to: dateText(preview.newDue, locale, offsetMinutes),
    days: Math.abs(preview.shiftDays),
  }
  return (
    <div className="space-y-2 text-sm">
      <Callout tone="cyan">
        {t(preview.shiftDays > 0 ? 'l6c.cs.setDue.later' : 'l6c.cs.setDue.earlier', text)}
      </Callout>
      {preview.pulledForward && <p className="text-secondary">{t('l6c.cs.setDue.early')}</p>}
    </div>
  )
}

export function UndoStrip({
  undo,
  busy,
  t,
  onUndo,
}: {
  undo: ScheduleUndo
  busy: boolean
  t: Translate
  onUndo: () => void
}): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-neutral-100 px-4 py-2 text-sm dark:bg-(--hub-panel)">
      <span role="status">{undo.message}</span>
      <Button variant="secondary" onClick={onUndo} disabled={busy}>
        {t('l6c.cs.undo')}
      </Button>
    </div>
  )
}

const todayKey = (offsetMinutes: number): string =>
  new Date(Date.now() - offsetMinutes * 60_000).toISOString().slice(0, 10)

interface DeckRow {
  id: number
  name: string
}
interface ApiCardRow {
  id: number
  content: unknown
  state: number
  reps: number
  due: string
}

/**
 * One page of a deck's cards (#2815). The list pages: a deck that holds more cards than this says how
 * many of how many it is showing and offers the next page, instead of reading the whole deck at once.
 */
const CARD_PAGE_SIZE = 50

/** The API's row to what the list draws, so the first page and the next one agree. */
function toScheduleCard(c: ApiCardRow): ScheduleCard {
  return {
    id: c.id,
    preview: schedulePreview(c.content),
    state: c.state,
    reps: c.reps,
    due: c.due,
  }
}

interface CardPage {
  cards: ApiCardRow[]
  total?: number
  nextCursor?: string | null
}

export function CardScheduleStudio({ locale }: { locale?: string }): React.ReactElement {
  const stored = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useAppTranslator(locale ?? stored)
  const offsetMinutes = useMemo(() => new Date().getTimezoneOffset(), [])

  const [decks, setDecks] = useState<DeckRow[] | null>(null)
  const [deckId, setDeckId] = useState<number | null>(null)
  const [cards, setCards] = useState<ScheduleCard[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [reload, setReload] = useState(0)
  // The list's paging (#2815): how many cards the deck holds, where the next page starts, and whether
  // that page is on its way or failed.
  const [total, setTotal] = useState<number | null>(null)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [moreBusy, setMoreBusy] = useState(false)
  const [moreError, setMoreError] = useState(false)
  // The deck read has its own counter: it runs once, and a failure used to leave a callout with no
  // way out, because the only thing that cleared `loadError` was a card read that could never start
  // while the deck list was empty (#2815).
  const [decksReload, setDecksReload] = useState(0)

  const [panel, setPanel] = useState<{ kind: 'forget' | 'setDue'; card: ScheduleCard } | null>(null)
  const [day, setDay] = useState('')
  const [preview, setPreview] = useState<PanelPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [undo, setUndo] = useState<ScheduleUndo | null>(null)

  useEffect(() => {
    // `decksReload` is the retry counter, and reading it here is what makes the list true: a retry
    // re-runs this same read, and the counter is the only thing that says so.
    void decksReload
    let live = true
    apiGet<{ decks: DeckRow[] }>('/api/decks', { offsetMinutes })
      .then((res) => {
        if (!live) return
        setDecks(res.decks)
        setDeckId((current) => current ?? res.decks[0]?.id ?? null)
      })
      .catch(() => live && setLoadError(true))
    return () => {
      live = false
    }
  }, [offsetMinutes, decksReload])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void reload
    if (deckId === null) return
    let live = true
    setCards(null)
    setTotal(null)
    setNextCursor(null)
    setMoreError(false)
    apiGet<CardPage>('/api/cards', { deckId, limit: CARD_PAGE_SIZE })
      .then((res) => {
        if (!live) return
        setLoadError(false)
        setCards(res.cards.map(toScheduleCard))
        setTotal(typeof res.total === 'number' ? res.total : null)
        setNextCursor(res.nextCursor ?? null)
      })
      .catch(() => live && setLoadError(true))
    return () => {
      live = false
    }
  }, [deckId, reload])

  // The next page continues from the cursor the last one returned, so a card written while the reader
  // is paging does not shift the list under them (#2815).
  const loadMore = async () => {
    if (deckId === null || nextCursor === null || moreBusy) return
    setMoreBusy(true)
    setMoreError(false)
    try {
      const res = await apiGet<CardPage>('/api/cards', {
        deckId,
        limit: CARD_PAGE_SIZE,
        cursor: nextCursor,
      })
      setCards((current) => [...(current ?? []), ...res.cards.map(toScheduleCard)])
      if (typeof res.total === 'number') setTotal(res.total)
      setNextCursor(res.nextCursor ?? null)
    } catch {
      setMoreError(true)
    } finally {
      setMoreBusy(false)
    }
  }

  const closePanel = () => {
    setPanel(null)
    setPreview(null)
    setError(null)
    setDay('')
  }

  const errorText = (err: unknown): string => {
    const code = err instanceof HubApiError ? err.code : undefined
    const key = code ? `l6c.cs.err.${code}` : ''
    const text = key ? t(key) : ''
    return text && text !== key ? text : t('l6c.cs.err.generic')
  }

  const route = (kind: 'forget' | 'setDue', id: number) =>
    `/api/cards/${id}/${kind === 'forget' ? 'forget' : 'set-due'}`

  const ask = async (confirm: boolean) => {
    if (!panel) return
    setBusy(true)
    setError(null)
    try {
      const body = panel.kind === 'forget' ? { confirm } : { day, offsetMinutes, confirm }
      const res = await apiSend<{
        lost?: { reps: number; lapses: number }
        oldDue?: string
        newDue?: string
        shiftDays?: number
        pulledForward?: boolean
        undo?: { before: ScheduleFields; after: ScheduleFields }
      }>(route(panel.kind, panel.card.id), 'POST', body)
      if (!confirm) {
        setPreview(
          panel.kind === 'forget'
            ? { kind: 'forget', reps: res.lost?.reps ?? 0, lapses: res.lost?.lapses ?? 0 }
            : {
                kind: 'setDue',
                day,
                oldDue: res.oldDue ?? '',
                newDue: res.newDue ?? '',
                shiftDays: res.shiftDays ?? 0,
                pulledForward: res.pulledForward ?? false,
              },
        )
        return
      }
      if (res.undo) {
        setUndo({
          cardId: panel.card.id,
          message:
            panel.kind === 'forget'
              ? t('l6c.cs.forget.done')
              : t('l6c.cs.setDue.done', {
                  date: dateText(res.newDue ?? '', resolved, offsetMinutes),
                }),
          ...res.undo,
        })
      }
      closePanel()
      setReload((n) => n + 1)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const runUndo = async () => {
    if (!undo) return
    setBusy(true)
    try {
      await apiSend(`/api/cards/${undo.cardId}/schedule-undo`, 'POST', {
        before: undo.before,
        after: undo.after,
      })
      // The server accepted the undo, so the strip retires. Keeping it on screen with a new message
      // left the button live, and a second press posted the same before/after pair again (#2815).
      setUndo(null)
      setReload((n) => n + 1)
    } catch (err) {
      setUndo({ ...undo, message: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div dir={dir} className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-strong sm:text-3xl">
          {t('l6c.cs.title')}
        </h1>
        <p className="mt-1.5 max-w-prose text-sm text-secondary">{t('l6c.cs.subtitle')}</p>
      </header>

      {decks && decks.length > 0 && (
        <SelectField
          label={t('l6c.cs.deck')}
          value={deckId ?? ''}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
            setUndo(null)
            setDeckId(Number(e.target.value))
          }}
        >
          {decks.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </SelectField>
      )}

      {undo && <UndoStrip undo={undo} busy={busy} t={t} onUndo={runUndo} />}
      {loadError && (
        <Callout tone="danger">
          <div className="flex flex-wrap items-center gap-3">
            <span>{t('l6c.cs.loadError')}</span>
            <Button
              variant="ghost"
              onClick={() => {
                setLoadError(false)
                setDecksReload((n) => n + 1)
              }}
            >
              {t('l6c.cs.retry')}
            </Button>
          </div>
        </Callout>
      )}
      {decks && decks.length === 0 && <EmptyState title={t('l6c.cs.noDecks')} />}
      {deckId !== null && !cards && !loadError && (
        <p className="text-sm text-secondary" role="status">
          {t('l6c.cs.loading')}
        </p>
      )}
      {cards && cards.length === 0 && <EmptyState title={t('l6c.cs.empty')} />}
      {cards && cards.length > 0 && (
        <p className="text-sm text-secondary" role="status">
          {t('l6c.cs.showing', { shown: cards.length, total: total ?? cards.length })}
        </p>
      )}
      {cards && cards.length > 0 && (
        <CardScheduleList
          cards={cards}
          t={t}
          locale={resolved}
          offsetMinutes={offsetMinutes}
          onSetDue={(card) => {
            setUndo(null)
            setDay(todayKey(offsetMinutes))
            setPanel({ kind: 'setDue', card })
          }}
          onForget={(card) => {
            setUndo(null)
            setPanel({ kind: 'forget', card })
          }}
        />
      )}
      {cards && nextCursor !== null && (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => void loadMore()} disabled={moreBusy}>
            {t('l6c.cs.loadMore')}
          </Button>
          {moreError && (
            <span className="text-sm text-secondary" role="alert">
              {t('l6c.cs.loadError')}
            </span>
          )}
        </div>
      )}

      <Modal
        open={panel !== null}
        onClose={closePanel}
        dir={dir}
        title={panel?.kind === 'forget' ? t('l6c.cs.forget.title') : t('l6c.cs.setDue.title')}
        description={panel?.card.preview}
        closeLabel={t('l6c.cs.close')}
        footer={
          <>
            <Button variant="ghost" onClick={closePanel} disabled={busy}>
              {t('l6c.cs.cancel')}
            </Button>
            {panel?.kind === 'setDue' && !preview && (
              <Button variant="primary" onClick={() => ask(false)} disabled={busy || !day}>
                {t('l6c.cs.setDue.preview')}
              </Button>
            )}
            {panel?.kind === 'forget' && !preview && (
              <Button variant="primary" onClick={() => ask(false)} disabled={busy}>
                {t('l6c.cs.forget.preview')}
              </Button>
            )}
            {preview && (
              <Button variant="primary" onClick={() => ask(true)} disabled={busy}>
                {preview.kind === 'forget'
                  ? t('l6c.cs.forget.confirm')
                  : t('l6c.cs.setDue.confirm', {
                      date: dateText(preview.newDue, resolved, offsetMinutes),
                    })}
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-3">
          {panel?.kind === 'setDue' && (
            <>
              <TextField
                type="date"
                label={t('l6c.cs.setDue.day')}
                value={day}
                min={todayKey(offsetMinutes)}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setDay(e.target.value)
                  setPreview(null)
                  setError(null)
                }}
              />
              <p className="text-sm text-secondary">{t('l6c.cs.setDue.note')}</p>
            </>
          )}
          {preview && (
            <PreviewBody preview={preview} t={t} locale={resolved} offsetMinutes={offsetMinutes} />
          )}
          {error && <Callout tone="danger">{error}</Callout>}
        </div>
      </Modal>
    </div>
  )
}

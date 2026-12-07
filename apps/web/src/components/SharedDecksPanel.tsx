'use client'

/**
 * Shared decks in a guild (SOC-1201 to 1205). Share one of your decks, study a shared deck from
 * your own copy, push an update, or remove a share. The group sees totals only, never who studied
 * what. Logical CSS properties mirror it in Arabic, and every state is a real, announced state.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface SharedDeckView {
  id: string
  title: string
  owner: string
  version: number
  cardCount: number
  mine: boolean
  studied: boolean
  membersStudied: number
  totalReviews: number
}

/** One plain line for an API refusal. A blocked card is named by the server, not shown here. */
export function deckErrorKey(code: unknown): string {
  if (code === 'cap') return 'l9.decks.err.cap'
  if (code === 'blocked_card') return 'l9.decks.err.blocked'
  return 'l9.decks.err.generic'
}

export function SharedDeckRow({
  deck,
  canRemove,
  t,
  onStudy,
  onUpdate,
  onRemove,
}: {
  deck: SharedDeckView
  canRemove: boolean
  t: Translator
  onStudy: (id: string) => void
  onUpdate: (id: string) => void
  onRemove: (id: string) => void
}) {
  return (
    <li
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="shared-deck"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{deck.title}</p>
          <p className="text-xs text-faint">
            {t.t('l9.decks.by', { owner: deck.owner })} ·{' '}
            {t.t('l9.decks.cards', { count: deck.cardCount, version: deck.version })}
          </p>
          <p className="text-xs text-faint">
            {t.t('l9.decks.counts', {
              members: deck.membersStudied ?? 0,
              reviews: deck.totalReviews ?? 0,
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => onStudy(deck.id)}>
            {t.t('l9.decks.study')}
          </Button>
          {deck.mine ? (
            <Button type="button" variant="secondary" onClick={() => onUpdate(deck.id)}>
              {t.t('l9.decks.update')}
            </Button>
          ) : null}
          {canRemove ? (
            <Button type="button" variant="ghost" onClick={() => onRemove(deck.id)}>
              {t.t('l9.decks.remove')}
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  )
}

export function SharedDecksPanel({
  guildId,
  alias,
  canModerate,
  locale,
}: {
  guildId: number | null
  alias: string
  canModerate: boolean
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [rows, setRows] = useState<SharedDeckView[] | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'not_member' | 'ok'>('loading')
  const [mine, setMine] = useState<{ id: number; name: string }[]>([])
  const [pick, setPick] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [mineError, setMineError] = useState<unknown>(null)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<{ decks: SharedDeckView[] }>(
        `/api/social/shared-decks?guildId=${guildId}`,
      )
      setRows(res.decks)
      setState('ok')
    } catch (e) {
      setState((e as { status?: number })?.status === 404 ? 'not_member' : 'error')
    }
  }, [guildId, alias])

  const loadMine = useCallback(() => {
    setMineError(null)
    apiGet<{ decks: { id: number; name: string }[] }>('/api/decks')
      .then((r) => setMine(r.decks))
      .catch((e) => setMineError(e))
  }, [])

  useEffect(() => {
    setState('loading')
    void load()
    loadMine()
  }, [load, loadMine])

  const fail = (e: unknown) =>
    setNote(t.t(deckErrorKey((e as { detail?: { code?: string } })?.detail?.code)))

  const share = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pick) return
    try {
      const res = await apiSend<{ skipped: number }>('/api/social/shared-decks', 'POST', {
        action: 'share',
        guildId,
        deckId: Number(pick),
      })
      setNote(
        res.skipped > 0 ? t.t('l9.decks.skipped', { count: res.skipped }) : t.t('l9.decks.shared'),
      )
      await load()
    } catch (err) {
      fail(err)
    }
  }

  const study = async (id: string) => {
    setNote(t.t('l9.decks.studying'))
    try {
      await apiSend('/api/social/shared-decks', 'POST', { action: 'study', shareId: id })
      setNote(t.t('l9.decks.opened'))
      await load()
    } catch (err) {
      fail(err)
    }
  }

  const update = async (id: string) => {
    try {
      const res = await apiSend<{ counts: { added: number; changed: number; removed: number } }>(
        '/api/social/shared-decks',
        'POST',
        {
          action: 'update',
          shareId: id,
          confirmLargeRemoval: confirm === id,
        },
      )
      setConfirm(null)
      setNote(t.t('l9.decks.updated', res.counts))
      await load()
    } catch (err) {
      if ((err as { detail?: { code?: string } })?.detail?.code === 'confirm_required') {
        setConfirm(id)
        setNote(t.t('l9.decks.confirmLarge'))
      } else fail(err)
    }
  }

  const remove = async (id: string) => {
    try {
      await apiSend('/api/social/shared-decks', 'POST', { action: 'remove', shareId: id })
      setNote(t.t('l9.decks.removeNote'))
      await load()
    } catch (err) {
      fail(err)
    }
  }

  if (guildId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.decks.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.decks.intro')}</p>
      </div>
      {state === 'ok' && mineError ? (
        <LocalizedLoadFailure error={mineError} what={t.t('l9.decks.pick')} onRetry={loadMine} />
      ) : state === 'ok' ? (
        <form onSubmit={share} className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
            {t.t('l9.decks.pick')}
            <select
              value={pick}
              onChange={(e) => setPick(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            >
              <option value="" />
              {mine.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" disabled={!pick}>
            {t.t('l9.decks.share')}
          </Button>
        </form>
      ) : null}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.decks.loading')}
        </p>
      ) : state === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.decks.error')}
        </p>
      ) : state === 'not_member' ? (
        <p className="text-sm text-faint">{t.t('l9.decks.notMember')}</p>
      ) : rows && rows.length === 0 ? (
        <p className="text-sm text-faint">{t.t('l9.decks.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {(rows ?? []).map((d) => (
            <SharedDeckRow
              key={d.id}
              deck={d}
              canRemove={d.mine || canModerate}
              t={t}
              onStudy={study}
              onUpdate={update}
              onRemove={remove}
            />
          ))}
        </ul>
      )}
    </Panel>
  )
}

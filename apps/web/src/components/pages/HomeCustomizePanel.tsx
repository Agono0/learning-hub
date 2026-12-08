'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import type { HomeSectionKind } from '@learning-hub/core/pages/home'
import type { HomeLayoutEntry, PinnedCard } from '@learning-hub/core/pages/home-layout'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  's6aj.home.customize': 'Arrange home',
  's6aj.home.done': 'Done',
  's6aj.home.up': 'Move up',
  's6aj.home.down': 'Move down',
  's6aj.home.show': 'Show',
  's6aj.home.hide': 'Hide',
  's6aj.home.cards': 'Pinned',
  's6aj.home.cardsEmpty': 'Pin pages to see them here.',
  's6aj.home.note.dismiss': 'Dismiss',
  's6aj.home.landing': 'Where the app opens',
  's6aj.home.landing.home': 'Home',
  's6aj.home.landing.last': 'The last page you had open',
  's6aj.home.landing.daily': 'Today’s daily page',
  's6aj.home.landing.saved': 'Saved',
  's6aj.home.failed': 'The home arrangement could not be saved.',
  'home.section.continue': 'Continue',
  'home.section.today': 'Today',
  'home.section.favorites': 'Favorites',
  'home.section.recent': 'Recent',
  'home.section.catch-up': 'Catch up',
  'home.section.reviews-due': 'Reviews due',
  'home.section.reminders': 'Reminders',
}
const t0: Translate = (key) => FALLBACK[key] ?? key

export interface HomeNoteView {
  id: string
  text: string
  link?: string | null
}

/** The pinned cards the home route built (PGS-552). */
export function HomeCardsView({
  cards,
  onOpen,
  t = t0,
}: {
  cards: PinnedCard[]
  onOpen?: (pageId: string) => void
  t?: Translate
}) {
  if (cards.length === 0) return null
  return (
    <section
      data-testid="home-cards"
      aria-label={t('s6aj.home.cards')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('s6aj.home.cards')}
      </h2>
      <ul className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
        {cards.map((card) => (
          <li key={card.id}>
            <button
              type="button"
              className="w-full rounded-xl border border-neutral-200/70 p-2 text-start hover:bg-neutral-50 dark:border-neutral-700/60 dark:hover:bg-neutral-800"
              onClick={() => onOpen?.(card.id)}
            >
              <span className="block font-medium">
                {card.icon && <span className="me-1">{card.icon}</span>}
                {card.title || card.id}
              </span>
              {card.line && <span className="mt-0.5 block opacity-60">{card.line}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The workspace note banner, with a per-person dismiss (PGS-553). */
export function HomeNoteBanner({
  note,
  onDismiss,
  t = t0,
}: {
  note: HomeNoteView
  onDismiss?: () => void
  t?: Translate
}) {
  return (
    <div
      data-testid="home-note"
      className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-status-warning-text dark:border-amber-800/60 dark:bg-amber-900/30 dark:text-amber-100"
    >
      <span>
        {note.text}
        {'\u00a0'}
        {note.link && (
          <a href={note.link} className="ms-2 underline" target="_blank" rel="noreferrer">
            {note.link}
          </a>
        )}
      </span>
      {onDismiss && (
        <button type="button" className="ms-2 underline" onClick={onDismiss}>
          {t('s6aj.home.note.dismiss')}
        </button>
      )}
    </div>
  )
}

/** The arrangement editor: reorder and hide the home sections, pick the landing (PGS-550, 551). */
export function HomeCustomizeView({
  layout,
  landing,
  onMove,
  onToggle,
  onLanding,
  failed,
  t = t0,
}: {
  layout: HomeLayoutEntry[]
  landing: 'home' | 'last' | 'daily'
  onMove?: (kind: HomeSectionKind, to: number) => void
  onToggle?: (kind: HomeSectionKind, visible: boolean) => void
  onLanding?: (kind: 'home' | 'last' | 'daily') => void
  failed?: boolean
  t?: Translate
}) {
  return (
    <section
      data-testid="home-customize"
      aria-label={t('s6aj.home.customize')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('s6aj.home.customize')}
      </h2>
      {failed && (
        <p role="alert" className="mt-1 text-xs text-danger-text">
          {t('s6aj.home.failed')}
        </p>
      )}
      <ul className="mt-2 space-y-1 text-xs">
        {layout.map((entry, index) => (
          <li key={entry.kind} className="flex items-center gap-2">
            <span className={entry.visible ? '' : 'opacity-50 line-through'}>
              {t(`home.section.${entry.kind}`)}
            </span>
            <span className="ms-auto flex gap-1">
              <button
                type="button"
                aria-label={`${t('s6aj.home.up')} ${entry.kind}`}
                disabled={index === 0}
                className="min-h-9 min-w-9 rounded border border-neutral-300 px-1.5 py-0.5 disabled:opacity-30 dark:border-neutral-600"
                onClick={() => onMove?.(entry.kind, index - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`${t('s6aj.home.down')} ${entry.kind}`}
                disabled={index === layout.length - 1}
                className="min-h-9 min-w-9 rounded border border-neutral-300 px-1.5 py-0.5 disabled:opacity-30 dark:border-neutral-600"
                onClick={() => onMove?.(entry.kind, index + 1)}
              >
                ↓
              </button>
              <button
                type="button"
                className="min-h-9 rounded border border-neutral-300 px-2.5 py-0.5 dark:border-neutral-600"
                onClick={() => onToggle?.(entry.kind, !entry.visible)}
              >
                {entry.visible ? t('s6aj.home.hide') : t('s6aj.home.show')}
              </button>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 text-xs">
        <p className="opacity-70">{t('s6aj.home.landing')}</p>
        <div className="mt-1 flex gap-3">
          {(['home', 'last', 'daily'] as const).map((kind) => (
            <label
              key={kind}
              className="flex items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11"
            >
              <input
                type="radio"
                name="home-landing"
                checked={landing === kind}
                onChange={() => onLanding?.(kind)}
              />
              {t(`s6aj.home.landing.${kind}`)}
            </label>
          ))}
        </div>
      </div>
    </section>
  )
}

interface LayoutPayload {
  layout: HomeLayoutEntry[]
  landing: { kind: 'home' | 'last' | 'daily' } | { kind: 'page'; pageId: string } | null
}

/** The panel as the app mounts it: reads the arrangement, writes each change. */
export function HomeCustomizePanel({
  workspaceId,
  t = t0,
}: {
  workspaceId: string
  t?: Translate
}) {
  const [data, setData] = useState<LayoutPayload | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    apiGet<LayoutPayload>('/api/home/layout', { workspaceId })
      .then(setData)
      .catch(() => setFailed(true))
  }, [workspaceId])
  useEffect(() => load(), [load])
  const send = useCallback(
    (body: unknown) => {
      apiSend(`/api/home/layout?workspaceId=${workspaceId}`, 'PUT', body)
        .then(() => setFailed(false))
        .catch(() => setFailed(true))
        .finally(load)
    },
    [workspaceId, load],
  )
  if (!data) return null
  return (
    <HomeCustomizeView
      layout={data.layout}
      landing={
        data.landing?.kind === 'last' || data.landing?.kind === 'daily' ? data.landing.kind : 'home'
      }
      onMove={(kind, to) => send({ move: { kind, to } })}
      onToggle={(kind, visible) => send({ visible: { kind, visible } })}
      onLanding={(kind) => send({ landing: { kind } })}
      failed={failed}
      t={t}
    />
  )
}

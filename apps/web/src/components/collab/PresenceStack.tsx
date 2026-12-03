'use client'
import React from 'react'
import { initialsOf, stackLayout, type PresenceState } from '@learning-hub/core/collab-presence'
import { MotionSurface } from '@/motion'

export type Translate = (key: string, params?: Record<string, string | number>) => string

export interface PresencePerson {
  userId: string
  state: PresenceState
  deviceCount: number
  tabCount: number
  color: string
}

const t0: Translate = (key) => key

/** The name shown for a person: the viewer is "You", everyone else by their id until profiles exist. */
export function personName(person: Pick<PresencePerson, 'userId'>, self: string, t: Translate) {
  return person.userId === self ? t('collab.presence.you') : person.userId
}

/** Header avatar stack: 8 avatars and a count. Order follows the flow of the page, so RTL reverses on its own. */
export function PresenceStack({
  people,
  self,
  t = t0,
}: {
  people: readonly PresencePerson[]
  self: string
  t?: Translate
}) {
  const { shown, overflow } = stackLayout(people)
  return (
    <ul
      data-testid="presence-stack"
      aria-label={t('collab.presence.stack-label', { count: people.length })}
      className="flex items-center -space-x-2 rtl:space-x-reverse"
    >
      {shown.map((p) => {
        const name = personName(p, self, t)
        return (
          <li
            key={p.userId}
            data-testid={`presence-avatar-${p.userId}`}
            data-state={p.state}
            title={`${name}, ${t(`collab.presence.state.${p.state}`)}`}
            style={{ backgroundColor: p.color }}
            className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-semibold text-white dark:border-neutral-900 ${p.state === 'offline' || p.state === 'away' ? 'border-dashed' : ''}`}
          >
            <span dir="auto">{initialsOf(name)}</span>
            {p.deviceCount > 1 ? (
              <span
                data-testid="presence-device-badge"
                className="absolute -bottom-1 -end-1 rounded-full bg-neutral-900 px-1 text-[10px] leading-4 text-white"
              >
                {p.deviceCount}
              </span>
            ) : null}
          </li>
        )
      })}
      {overflow > 0 ? (
        <li
          data-testid="presence-overflow"
          dir="ltr"
          className="flex h-8 min-w-8 items-center justify-center rounded-full border-2 border-white bg-neutral-200 px-1 text-xs font-medium text-neutral-800 dark:border-neutral-900 dark:bg-neutral-700 dark:text-neutral-100"
        >
          {t('collab.presence.more', { count: overflow })}
        </li>
      ) : null}
    </ul>
  )
}

/** The participant panel: everyone, not capped, with state, devices and the choice to stay hidden. */
export function PresencePanelView({
  people,
  self,
  loading,
  error,
  hidden,
  onHiddenChange,
  t = t0,
}: {
  people: readonly PresencePerson[]
  self: string
  loading: boolean
  error: string | null
  hidden: boolean
  onHiddenChange: (hidden: boolean) => void
  t?: Translate
}) {
  const others = people.filter((p) => p.userId !== self)
  return (
    <MotionSurface id="collab.presence-panel" as="div" className="contents">
      <section
        data-testid="presence-panel"
        aria-label={t('collab.presence.title')}
        className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            {t('collab.presence.title')}
          </h2>
          <PresenceStack people={people} self={self} t={t} />
        </div>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}
        {loading && people.length === 0 ? (
          <p aria-live="polite" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
            {t('collab.presence.loading')}
          </p>
        ) : null}
        {!loading && !error && others.length === 0 ? (
          <p
            data-testid="presence-empty"
            className="mt-3 text-sm text-neutral-500 dark:text-neutral-400"
          >
            {t('collab.presence.only-you')}
          </p>
        ) : null}
        <ul className="mt-3 space-y-2">
          {people.map((p) => (
            <li
              key={p.userId}
              data-testid={`presence-row-${p.userId}`}
              className="flex flex-wrap items-center gap-2 rounded-xl bg-neutral-900/[0.03] p-2 dark:bg-white/5"
            >
              <span
                aria-hidden="true"
                style={{ backgroundColor: p.color }}
                className="inline-block h-3 w-3 rounded-full"
              />
              <span
                dir="auto"
                className="text-sm font-medium text-neutral-800 dark:text-neutral-200"
              >
                {personName(p, self, t)}
              </span>
              <span className="text-xs text-neutral-600 dark:text-neutral-300">
                {t(`collab.presence.state.${p.state}`)}
              </span>
              {p.deviceCount > 1 ? (
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('collab.presence.devices', { count: p.deviceCount })}
                </span>
              ) : null}
              {p.tabCount > 1 ? (
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('collab.presence.tabs', { count: p.tabCount })}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        <label className="mt-3 flex min-h-11 items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
          <input
            type="checkbox"
            checked={hidden}
            onChange={(e) => onHiddenChange(e.target.checked)}
          />
          {t('collab.presence.hide')}
        </label>
      </section>
    </MotionSurface>
  )
}

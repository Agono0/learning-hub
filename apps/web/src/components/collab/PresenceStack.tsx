'use client'
import React, { useEffect, useState } from 'react'
import { UserRound } from 'lucide-react'
import { initialsOf, stackLayout, type PresenceState } from '@learning-hub/core/collab-presence'
import { avatarFallback } from '@learning-hub/core/presence/avatar'
import {
  DARK_PAGE,
  LIGHT_PAGE,
  MARK_CONTRAST_RATIO,
  contrastRatio,
  markColor,
} from '@learning-hub/core/presence/contrast'
import type { DeviceSessionRow, PresenceSettings } from '@learning-hub/core/collaborative'
import { PresencePrivacySettings } from './PresencePrivacySettings'
import { QueueSizeChip, type QueueFacts } from './QueueSizeChip'
import { MotionSurface } from '@/motion'
import './collab-lane-catalogs'

export type Translate = (key: string, params?: Record<string, string | number>) => string

export interface PresencePerson {
  userId: string
  state: PresenceState
  deviceCount: number
  tabCount: number
  color: string
  /** One row per device, when the host has session rows to group. No name: see `groupDeviceRows`. */
  devices?: DeviceSessionRow[]
}

const t0: Translate = (key) => key

/** The page's theme, read from the document class the theme applier sets. */
function usePageTheme(): 'light' | 'dark' {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  useEffect(() => {
    const read = () =>
      setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return theme
}

/**
 * The colour a person's mark is drawn in (COL-1114). A colour that does not reach 3 to 1 against the
 * page is replaced by the palette colour for that slot, because a mark nobody can see is not a mark;
 * the text on it is chosen the same way.
 */
function markFor(
  color: string,
  index: number,
  theme: 'light' | 'dark',
): { background: string; text: string } {
  const page = theme === 'dark' ? DARK_PAGE : LIGHT_PAGE
  const background =
    contrastRatio(color, page) >= MARK_CONTRAST_RATIO ? color : markColor(index, theme)
  const text = contrastRatio(background, '#ffffff') >= MARK_CONTRAST_RATIO ? '#ffffff' : '#111111'
  return { background, text }
}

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
  const theme = usePageTheme()
  return (
    <ul
      data-testid="presence-stack"
      aria-label={t('collab.presence.stack-label', { count: people.length })}
      className="flex items-center -space-x-2 rtl:space-x-reverse"
    >
      {shown.map((p, index) => {
        const name = personName(p, self, t)
        // A name with no letter at all (an emoji, a symbol) shows a person shape instead of a guess.
        const fallback = avatarFallback(name)
        const mark = markFor(p.color, index, theme)
        return (
          <li
            key={p.userId}
            data-testid={`presence-avatar-${p.userId}`}
            data-state={p.state}
            title={`${name}, ${t(`collab.presence.state.${p.state}`)}`}
            style={{ backgroundColor: mark.background, color: mark.text }}
            className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-semibold dark:border-neutral-900 ${p.state === 'offline' || p.state === 'away' ? 'border-dashed' : ''}`}
          >
            {fallback.kind === 'person' ? (
              <UserRound
                className="h-4 w-4"
                aria-label={t('collab.presence.avatar.person')}
                role="img"
              />
            ) : (
              <span dir="auto">{initialsOf(name)}</span>
            )}
            {p.deviceCount > 1 ? (
              <span
                data-testid="presence-device-badge"
                className="absolute -bottom-1 -end-1 rounded-full bg-neutral-900 px-1 text-10 leading-4 text-white"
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
          className="flex h-8 min-w-8 items-center justify-center rounded-full border-2 border-white bg-neutral-200 px-1 text-xs font-medium text-neutral-800 dark:border-neutral-900 dark:bg-neutral-700 dark:text-neutral-100"
        >
          <bdi dir="ltr">{t('collab.presence.more', { count: overflow })}</bdi>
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
  privacy,
  queue,
  t = t0,
}: {
  people: readonly PresencePerson[]
  self: string
  loading: boolean
  error: string | null
  hidden: boolean
  onHiddenChange: (hidden: boolean) => void
  /** The three privacy switches, when the host keeps them. Without them the old opt-out box shows. */
  privacy?: {
    settings: PresenceSettings
    onChange: (next: PresenceSettings) => void
    role?: 'write' | 'read'
  }
  /** The offline queue snapshot (COL-014), when the host has storage to read. */
  queue?: QueueFacts | null
  t?: Translate
}) {
  const others = people.filter((p) => p.userId !== self)
  const now = Date.now()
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
          <div className="flex items-center gap-2">
            <QueueSizeChip facts={queue ?? null} t={t} />
            <PresenceStack people={people} self={self} t={t} />
          </div>
        </div>
        {error ? (
          <p dir="auto" role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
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
              {p.devices && p.devices.length > 0 ? (
                <ul data-testid={`presence-devices-${p.userId}`} className="w-full space-y-1 ps-5">
                  {p.devices.map((device) => {
                    const seconds = Math.max(0, Math.round((now - device.lastSeenAt) / 1000))
                    return (
                      <li
                        key={device.deviceId}
                        data-testid="presence-device-row"
                        data-state={device.state}
                        className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400"
                      >
                        <span>{t(`collab.presence.state.${device.state}`)}</span>
                        {device.tabCount > 1 ? (
                          <span>{t('collab.presence.tabs', { count: device.tabCount })}</span>
                        ) : null}
                        <span>
                          {seconds <= 5
                            ? t('collab.presence.device.now')
                            : t('collab.presence.device.seen', { seconds })}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
        {privacy ? (
          <PresencePrivacySettings
            settings={privacy.settings}
            onChange={privacy.onChange}
            role={privacy.role}
            t={t}
          />
        ) : (
          <label className="mt-3 flex min-h-11 items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(e) => onHiddenChange(e.target.checked)}
            />
            {t('collab.presence.hide')}
          </label>
        )}
      </section>
    </MotionSurface>
  )
}

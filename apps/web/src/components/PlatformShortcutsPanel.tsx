'use client'

/**
 * Keyboard shortcuts settings (spec 25, PLAT-049, PLAT-061). Shows the one shared table with this
 * platform's modifier and the conflict line so a clash is named rather than silently dropped.
 *
 * There is no global quick-capture switch here. The page used to draw one over the device setting
 * `platform.shortcuts.global-capture`, and no shell in this repo registers a global hotkey: the
 * web app binds nothing for it, `apps/native` has no global-shortcut binding, and the core
 * `registerGlobalHotkey` is a predicate over a flag the app never learns (PLAT-170). A switch whose
 * value no shell acts on is a promise the code cannot keep, so it is gone rather than rewired to
 * say "active" over nothing. The quick-capture row stays in the table below with the rest of the
 * inventory.
 *
 * Key names stay in English in every language (the Arabic and RTL note on PLAT-049): only the
 * action labels are translated.
 */
import React, { useEffect, useState } from 'react'
import {
  APP_SHORTCUTS,
  findConflicts,
  shortcutRows,
  type ShellPlatform,
  type ShortcutGroup,
} from '@learning-hub/core/platform-shortcuts'
import { MotionSurface } from '@/motion'
import { Callout, PageHeader } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

const GROUPS: ShortcutGroup[] = ['navigation', 'editing', 'capture']

/** The shell this page is running in, from the user agent. Server render says `web`. */
export function shellPlatformOf(userAgent: string | null): ShellPlatform {
  if (!userAgent) return 'web'
  if (/android|windows|linux|cros/i.test(userAgent)) return 'windows'
  if (/mac os|macintosh|iphone|ipad/i.test(userAgent)) return 'macos'
  return 'web'
}

export function PlatformShortcutsPanel({ locale: localeProp }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = localeProp ?? stored ?? 'en'
  const { t, dir } = useAppTranslator(locale)

  const [platform, setPlatform] = useState<ShellPlatform>('web')

  useEffect(() => {
    setPlatform(shellPlatformOf(typeof navigator === 'undefined' ? null : navigator.userAgent))
  }, [])

  const rows = shortcutRows(platform)
  const conflicts = findConflicts(APP_SHORTCUTS, platform)

  return (
    <div className="flex w-full flex-col gap-6" dir={dir}>
      <MotionSurface id="settings.shortcuts" className="flex flex-col gap-6">
        <PageHeader
          title={t('platform.shortcuts.title')}
          subtitle={t('platform.shortcuts.subtitle')}
        />

        {GROUPS.map((group) => (
          <section
            key={group}
            className="rounded-2xl border border-neutral-200 bg-surface p-5 dark:border-(--hub-border)"
          >
            <h2 className="text-sm font-medium text-strong">
              {t(`platform.shortcuts.group.${group}`)}
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-secondary">
              {rows
                .filter((row) => row.group === group)
                .map((row) => (
                  <li key={row.action} className="flex flex-wrap items-center gap-2">
                    <span className="text-strong">{t(row.labelKey)}</span>
                    <kbd
                      className="ms-auto rounded border border-neutral-200 bg-surface-elevated px-2 py-0.5 font-mono text-xs text-strong dark:border-(--hub-border)"
                      dir="ltr"
                    >
                      {row.combo}
                    </kbd>
                  </li>
                ))}
            </ul>
          </section>
        ))}

        <section className="rounded-2xl border border-neutral-200 bg-surface p-5 dark:border-(--hub-border)">
          <h2 className="text-sm font-medium text-strong">
            {t('platform.shortcuts.conflicts.title')}
          </h2>
          {conflicts.length === 0 ? (
            <p className="mt-1 text-sm text-secondary">{t('platform.shortcuts.conflicts.none')}</p>
          ) : (
            <Callout tone="warning">
              <ul className="flex flex-col gap-1">
                {conflicts.map((conflict) => (
                  <li key={`${conflict.combo}-${conflict.actions.join('-')}`}>
                    {t('platform.shortcuts.conflicts.row', {
                      combo: conflict.combo,
                      first: conflict.actions[0],
                      second: conflict.actions[1],
                    })}
                  </li>
                ))}
              </ul>
            </Callout>
          )}
          <p className="mt-3 text-xs text-tertiary">{t('platform.shortcuts.keyLanguage')}</p>
        </section>
      </MotionSurface>
    </div>
  )
}

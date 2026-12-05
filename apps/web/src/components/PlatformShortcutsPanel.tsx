'use client'

/**
 * Keyboard shortcuts settings (spec 25, PLAT-049, PLAT-061, PLAT-170). Shows the one shared table
 * with this platform's modifier, the global quick-capture switch with the shell it needs when this
 * one lacks it, and the conflict line so a clash is named rather than silently dropped.
 *
 * The two states `blocked-fullscreen` and `os-conflict` have their lines but cannot show yet: the
 * only signals that would raise them (a fullscreen app in front, the OS owning the combo) come
 * from the native shell, and nothing reports them here, so both inputs below are false.
 *
 * Key names stay in English in every language (the Arabic and RTL note on PLAT-049): only the
 * action labels are translated.
 */
import React, { useEffect, useState } from 'react'
import {
  APP_SHORTCUTS,
  findConflicts,
  globalCaptureShortcut,
  globalHotkeyState,
  shortcutRows,
  type ShellPlatform,
  type ShortcutGroup,
} from '@learning-hub/core/platform-shortcuts'
import { shown as shellFeatureShown } from '@learning-hub/core/shells/unavailable'
import type { Shell } from '@learning-hub/core/shells/shells'
import { MotionSurface } from '@/motion'
import { Callout, PageHeader, Toggle } from '@/ui'
import { readStoredSetting, useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { detectShell } from '@/lib/platform-surface-facts'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

const GROUPS: ShortcutGroup[] = ['navigation', 'editing', 'capture']
const GLOBAL_CAPTURE_SETTING = 'platform.shortcuts.global-capture'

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
  const [shell, setShell] = useState<Shell>('tab')
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    setPlatform(shellPlatformOf(typeof navigator === 'undefined' ? null : navigator.userAgent))
    setShell(
      detectShell(
        typeof navigator === 'undefined' ? null : navigator.userAgent,
        typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window,
      ),
    )
    setEnabled(Boolean(readStoredSetting(GLOBAL_CAPTURE_SETTING)))
  }, [])

  const rows = shortcutRows(platform)
  const conflicts = findConflicts(APP_SHORTCUTS, platform)
  const state = globalHotkeyState({ enabled, fullscreenExclusive: false, osOwnsCombo: false })
  const captureCombo = rows.find((row) => row.action === globalCaptureShortcut().action)?.combo
  // A global hotkey needs the native shell: on a tab or a phone the switch is disabled and the
  // copy names the shell that has it, never "coming soon" (AMB-3605 rules 1 and 2).
  const captureAvailability = shellFeatureShown('global-capture', shell)
  // Core answers with a reason code and the shells that have the feature; the words are this
  // page's, in the reader's language. The catalog copy is checked against the prohibited wording
  // by a test (AMB-3605 rule 2), since the copy no longer comes from core at run time.
  const captureReason = captureAvailability.reason
  const captureNote = captureReason
    ? t('platform.shortcuts.unavailable.only-in', {
        shells: new Intl.ListFormat(locale, { type: 'disjunction' }).format(
          captureReason.shells.map((s) => t(`platform.shortcuts.shell.${s}`)),
        ),
      })
    : null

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
          <Toggle
            checked={enabled}
            disabled={captureAvailability.state !== 'enabled'}
            onChange={(next) => {
              setEnabled(next)
              writeStoredSetting(GLOBAL_CAPTURE_SETTING, next)
            }}
            label={t('platform.shortcuts.global.label')}
            description={t('platform.shortcuts.global.description')}
            stateLabel={t(
              enabled ? 'platform.shortcuts.state.active' : 'platform.shortcuts.state.off',
            )}
          />
          {captureNote ? (
            <p className="mt-2 text-sm text-secondary" data-testid="global-capture-shell-note">
              {captureNote}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <kbd
              className="rounded border border-neutral-200 bg-surface-elevated px-2 py-0.5 font-mono text-xs text-strong dark:border-(--hub-border)"
              dir="ltr"
            >
              {captureCombo}
            </kbd>
            {state === 'blocked-fullscreen' || state === 'os-conflict' ? (
              <span className="text-sm text-secondary">
                {t(`platform.shortcuts.state.${state}`)}
              </span>
            ) : null}
          </div>
        </section>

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

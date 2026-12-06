'use client'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { NOTES_COMMANDS } from '@learning-hub/core/commands/catalog'
import {
  buildHelpOverlay,
  helpPrintText,
  type HelpEntry,
  type HelpOverlay,
  type HelpScope,
} from '@learning-hub/core/pages/shortcut-help'
import type { CommandContext } from '@learning-hub/core/commands/registry'
import { type HotkeyPlatform } from '@learning-hub/core/commands/hotkeys'
import { SHELLS, type Shell } from '@learning-hub/core/shells/shells'
import {
  forShell,
  mapIsConsistent,
  phoneHelp,
  type Shortcut,
} from '@learning-hub/core/shells/shortcuts'
import type { Translate } from './SuggestionPanel'
import { detectPlatform } from '@/lib/platform'
import { detectShell } from '@/lib/platform-surface-facts'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { chordWords } from '@learning-hub/core/pages/index'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'help.overlay.title': 'Keyboard shortcuts',
  'help.overlay.search': 'Search shortcuts',
  'help.overlay.empty': 'No shortcut matches that search.',
  'help.overlay.unbound': 'Not set',
  'help.overlay.close': 'Close',
  'help.overlay.scope.editor': 'Editor',
  'help.overlay.scope.global': 'Anywhere',
  'help.overlay.scope.note': 'On a page',
  'help.overlay.scope.daily': 'Daily note',
  'help.overlay.scope.graph': 'Graph',
  'help.overlay.scope.dialog': 'In dialogs',
  'help.overlay.hint': 'Press Escape to close',
  'help.overlay.save-sheet': 'Save the shortcut sheet',
}

const t0: Translate = (key) => FALLBACK[key] ?? key

/** The heading a scope group shows, in the order the core overlay lists scopes. */
export function scopeHeading(scope: HelpScope, t: Translate = t0): string {
  const key = `help.overlay.scope.${scope}`
  const label = t(key)
  return label === key ? scope : label
}

/** The printed sheet as plain text: one `label<TAB>chord` row per shortcut (PGS-304). */
export function shortcutSheetText(overlay: HelpOverlay, t: Translate = t0): string {
  return helpPrintText(overlay, (key) => t(key))
}

/**
 * The sheet's shortcut map with its shell column (AMB-3602 rule 1). A bound chord can only be
 * received where a keyboard is, so the phone shell is not in its shells; an unbound action stays
 * reachable from the menu in every shell.
 */
export function shellShortcutMap(entries: readonly HelpEntry[]): Shortcut[] {
  return entries.map((entry) => ({
    action: entry.id,
    keys: entry.chord ?? '',
    shells: entry.bound ? (['tab', 'desktop'] as Shell[]) : [...SHELLS],
    alternative: null,
  }))
}

/**
 * The actions this shell can receive a chord for (AMB-3602 rules 2 and 7): nothing is shown in a
 * shell that cannot receive it. A map that fails its own consistency check receives nothing.
 */
export function chordActionsForShell(entries: readonly HelpEntry[], shell: Shell): Set<string> {
  const map = shellShortcutMap(entries)
  const consistency = mapIsConsistent(map)
  return new Set(forShell(consistency.ok ? map : [], shell).map((entry) => entry.action))
}

/**
 * The overlay as the printed sheet shows it (AMB-3602 rule 6): a shell that cannot receive a
 * chord prints the menu path instead, so the saved sheet and the on-screen sheet cannot disagree.
 */
export function sheetOverlayFor(
  overlay: HelpOverlay,
  shell: Shell,
  t: Translate = t0,
): HelpOverlay {
  const chordActions = chordActionsForShell(overlay.entries, shell)
  return {
    ...overlay,
    entries: overlay.entries.map((entry) =>
      entry.bound && !chordActions.has(entry.id)
        ? { ...entry, display: entry.menuPath ?? phoneHelp(t(entry.titleKey)).text }
        : entry,
    ),
  }
}

/** Hand the sheet to the person as a text file. Returns the file name it used. */
export function downloadShortcutSheet(text: string): string {
  const name = 'shortcuts.txt'
  if (typeof document === 'undefined') return name
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
  return name
}

/**
 * The help overlay (spec 04 PGS-302, PGS-303): every bound shortcut grouped by scope, with the
 * chords drawn as keycaps, a search that filters on the printed chord or the label, and a row for an
 * action with nothing bound. The grouping and the search come from the core overlay, so the printed
 * sheet and the on-screen sheet cannot disagree.
 */
export function ShortcutHelpOverlayView({
  overlay,
  query,
  onQueryChange,
  onClose,
  onSaveSheet,
  platform = 'other',
  shell = 'desktop',
  t = t0,
}: {
  overlay: HelpOverlay
  query: string
  onQueryChange: (value: string) => void
  onClose: () => void
  onSaveSheet?: () => void
  /** The platform the chords are spoken for, so a screen reader hears Command or Control. */
  platform?: HotkeyPlatform
  /** The shell the sheet is open in; a shell that cannot receive a chord shows the menu path. */
  shell?: Shell
  t?: Translate
}) {
  const panel = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    panel.current?.focus()
  }, [])

  const chordActions = useMemo(() => chordActionsForShell(overlay.entries, shell), [overlay, shell])

  const grouped = useMemo(() => {
    const byScope = new Map<HelpScope, HelpEntry[]>()
    for (const entry of overlay.entries) {
      const list = byScope.get(entry.scope) ?? []
      list.push(entry)
      byScope.set(entry.scope, list)
    }
    return overlay.scopeOrder
      .map((scope) => ({ scope, entries: byScope.get(scope) ?? [] }))
      .filter((group) => group.entries.length > 0)
  }, [overlay])

  const rootRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(rootRef, true)
  return (
    <FocusTrap
      nodeRef={rootRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/20 p-4 backdrop-blur-sm"
      onEscape={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t('help.overlay.title')}
        tabIndex={-1}
        data-testid="shortcut-help-overlay"
        className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-2xl border border-white/60 bg-white/90 p-5 shadow-xl outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30 dark:focus-visible:ring-white/30 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/90"
      >
        <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <h2 className="text-base font-medium text-neutral-900 dark:text-neutral-100">
            {t('help.overlay.title')}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveSheet}
              className="min-h-11 rounded-xl px-3 text-sm text-neutral-600 hover:bg-neutral-900/5 dark:text-neutral-300 dark:hover:bg-white/10"
            >
              {t('help.overlay.save-sheet')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl px-3 text-sm text-neutral-600 hover:bg-neutral-900/5 dark:text-neutral-300 dark:hover:bg-white/10"
            >
              {t('help.overlay.close')}
            </button>
          </div>
        </div>
        <label htmlFor="help-search" className="sr-only">
          {t('help.overlay.search')}
        </label>
        <input
          id="help-search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t('help.overlay.search')}
          className="mt-3 min-h-11 w-full rounded-xl border border-neutral-200/80 bg-white/80 px-3 text-sm text-start text-neutral-800 placeholder:text-neutral-400 dark:border-neutral-700/70 dark:bg-neutral-900/70 dark:text-neutral-100"
        />
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
          {overlay.noMatch ? (
            <p aria-live="polite" className="text-sm text-neutral-500 dark:text-neutral-400">
              {t('help.overlay.empty')}
            </p>
          ) : null}
          {grouped.map((group) => (
            <section key={group.scope} className="mt-4 first:mt-0">
              <h3 className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                {scopeHeading(group.scope, t)}
              </h3>
              <dl className="mt-2 space-y-1">
                {group.entries.map((entry) => (
                  <div
                    key={entry.id}
                    data-testid={`help-entry-${entry.id}`}
                    className="flex min-h-11 flex-col items-start gap-1 rounded-lg px-2 py-2 hover:bg-neutral-900/[0.03] dark:hover:bg-white/5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-0"
                  >
                    <dt className="min-w-0 break-words text-sm text-start text-neutral-800 dark:text-neutral-200">
                      {t(entry.titleKey)}
                    </dt>
                    <dd
                      className="flex shrink-0 items-center gap-1"
                      aria-label={
                        entry.bound && entry.chord && chordActions.has(entry.id)
                          ? chordWords(entry.chord, platform)
                          : undefined
                      }
                    >
                      {entry.bound && chordActions.has(entry.id) ? (
                        entry.keycaps.map((step, index) => (
                          <span key={index} className="flex items-center gap-1">
                            {index > 0 ? (
                              <span className="text-xs text-neutral-400">then</span>
                            ) : null}
                            {step.map((cap) => (
                              <kbd
                                key={cap}
                                className="rounded-md border border-neutral-300/80 bg-white/70 px-1.5 py-0.5 text-xs text-neutral-700 dark:border-neutral-600/70 dark:bg-neutral-800/70 dark:text-neutral-200"
                              >
                                {cap}
                              </kbd>
                            ))}
                          </span>
                        ))
                      ) : entry.bound ? (
                        <span
                          className="text-xs text-neutral-500 dark:text-neutral-400"
                          data-testid={`help-menu-path-${entry.id}`}
                        >
                          {entry.menuPath ?? phoneHelp(t(entry.titleKey)).text}
                        </span>
                      ) : (
                        <span className="text-xs text-neutral-400">
                          {t('help.overlay.unbound')}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          {t('help.overlay.hint')}
        </p>
      </div>
    </FocusTrap>
  )
}

/** The overlay as the app opens it: the core builds the sheet for the current scope and search. */
export function ShortcutHelpOverlay({
  open,
  onClose,
  scope = 'global' as CommandContext,
  t,
}: {
  open: boolean
  onClose: () => void
  scope?: CommandContext
  t?: Translate
}) {
  const translate = t ?? t0
  const [query, setQuery] = useState('')
  // SSR has no navigator, so the first render is 'other' and the mount reads the real platform.
  const [platform, setPlatform] = useState<HotkeyPlatform>('other')
  // Same for the shell: a server render is the tab shell, the mount reads the real one.
  const [shell, setShell] = useState<Shell>('tab')
  useEffect(() => {
    setPlatform(detectPlatform())
    setShell(
      detectShell(
        typeof navigator === 'undefined' ? null : navigator.userAgent,
        typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window,
      ),
    )
  }, [])

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  const overlay = useMemo(
    () =>
      buildHelpOverlay({
        definitions: NOTES_COMMANDS,
        platform,
        scope,
        query,
        translate: (key) => translate(key),
      }),
    [scope, query, translate, platform],
  )

  if (!open) return null
  return (
    <ShortcutHelpOverlayView
      overlay={overlay}
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      onSaveSheet={() =>
        downloadShortcutSheet(
          shortcutSheetText(sheetOverlayFor(overlay, shell, translate), translate),
        )
      }
      platform={platform}
      shell={shell}
      t={translate}
    />
  )
}

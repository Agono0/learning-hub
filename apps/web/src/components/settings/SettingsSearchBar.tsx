'use client'

/**
 * Settings search on /settings (SET-002). The index is built from the typed
 * registry declarations, never from rendered DOM, so a collapsed section still
 * matches and a query never depends on what happens to be mounted.
 *
 * Choosing a result jumps to the setting: the row itself when it is on the
 * page, the section anchor when it is not, and the row is highlighted for two
 * seconds. Reduced motion gets an instant jump and no highlight animation,
 * which is the case the test renders.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { buildSettingsSearchIndex } from '@learning-hub/core/i18n/settings-search'
import { searchSettings } from '@learning-hub/core/i18n/settings-search'
import { motionOK } from '@/lib/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

export interface SettingsTarget {
  id: string
  section: string
}

/** Duck-typed so the jump can be tested without a DOM. */
function isElement(node: unknown): node is HTMLElement {
  return typeof (node as HTMLElement | null)?.scrollIntoView === 'function'
}

/** Scroll behavior for a jump: instant when the user asked for less motion. */
export function scrollBehaviorFor(reducedMotion: boolean): ScrollBehavior {
  return reducedMotion ? 'auto' : 'smooth'
}

/**
 * The element a result should land on: the row itself, else the page anchor
 * for its registry section. The anchor map lives with the page because page
 * anchors and registry sections are named differently on purpose.
 */
export function targetElement(
  doc: Document,
  target: SettingsTarget,
  anchorForSection: Record<string, string> = {},
): HTMLElement | null {
  const row = doc.getElementById(target.id)
  if (isElement(row)) return row
  const anchorId = anchorForSection[target.section] ?? `settings-${target.section}`
  const anchor = doc.getElementById(anchorId)
  return isElement(anchor) ? anchor : null
}

/**
 * Scrolls to a result and marks it. Returns false when neither the row nor the
 * section is on the page, so the caller can say so instead of doing nothing.
 */
export function jumpToSetting(
  doc: Document,
  target: SettingsTarget,
  reducedMotion: boolean,
  anchorForSection: Record<string, string> = {},
): boolean {
  const el = targetElement(doc, target, anchorForSection)
  if (!el) return false
  el.scrollIntoView({ behavior: scrollBehaviorFor(reducedMotion), block: 'center' })
  el.focus?.({ preventScroll: true })
  if (!reducedMotion) {
    el.classList.add('settings-search-hit')
    setTimeout(() => el.classList.remove('settings-search-hit'), 2000)
  }
  return true
}

const INDEX = buildSettingsSearchIndex(SETTINGS_REGISTRY.values())

export function SettingsSearchBar({
  anchorForSection = {},
  onJump,
}: {
  /** Registry section to page anchor id, for a row that is not mounted. */
  anchorForSection?: Record<string, string>
  onJump?: (target: SettingsTarget) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const [reduced, setReduced] = useState(false)
  const listRef = useRef<HTMLUListElement>(null)

  // Read the preference after mount: reading it during render would make the
  // server and client markup disagree.
  useEffect(() => setReduced(!motionOK()), [])

  const matches = useMemo(
    () => (query.trim() ? searchSettings(INDEX, query).slice(0, 8) : []),
    [query],
  )

  const pick = (target: SettingsTarget) => {
    onJump?.(target)
    // The page may expand a collapsed section first, so the row exists on the
    // next frame rather than this one.
    requestAnimationFrame(() => jumpToSetting(document, target, reduced, anchorForSection))
    setOpen(false)
    setQuery('')
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((at) => Math.min(at + 1, Math.max(matches.length - 1, 0)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((at) => Math.max(at - 1, 0))
    } else if (event.key === 'Enter') {
      const match = matches[active]
      if (match) {
        event.preventDefault()
        pick(match)
      }
    }
  }

  return (
    <div className="relative mt-1.5" onKeyDown={onKeyDown}>
      <div className="flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white px-3 dark:border-(--hub-border) dark:bg-(--hub-sunken)">
        <Search aria-hidden className="h-4 w-4 shrink-0 text-tertiary" />
        <input
          type="search"
          role="combobox"
          aria-expanded={open && query.trim().length > 0}
          aria-controls="settings-search-list"
          aria-label={t('l11b.settingsSearch.label')}
          placeholder={t('l11b.settingsSearch.placeholder')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          className="w-full bg-transparent py-2 text-sm text-body outline-none"
        />
      </div>

      {open && query.trim().length > 0 && (
        <div className="panel absolute inset-x-0 top-full z-30 mt-1 rounded-2xl p-2 shadow-lg">
          {matches.length === 0 ? (
            <p className="px-2 py-3 text-sm text-tertiary" role="status">
              {t('l11b.settingsSearch.empty')}
            </p>
          ) : (
            <>
              <p className="px-2 pb-1 text-xs text-tertiary" role="status">
                {t('l11b.settingsSearch.results', { count: matches.length })}
              </p>
              <ul
                ref={listRef}
                id="settings-search-list"
                role="listbox"
                className="max-h-72 overflow-y-auto"
              >
                {matches.map((match, i) => (
                  <li key={match.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={i === active}
                      onClick={() => pick(match)}
                      onMouseEnter={() => setActive(i)}
                      className={[
                        'flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2 text-start text-sm',
                        i === active ? 'bg-hub-accent/10 text-ac-text' : 'text-body',
                      ].join(' ')}
                    >
                      <span>{t(settingLabelKey(match.id))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function settingLabelKey(id: string): string {
  return SETTINGS_REGISTRY.get(id)?.labelKey ?? id
}

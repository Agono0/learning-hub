'use client'

/**
 * Finding a setting across the layout's widgets (DSG-604): a search field for the designer toolbar
 * with results grouped by widget. Choosing a result selects that widget, opens its panel at the
 * field and highlights it for two seconds, without motion under reduced motion. A search never
 * changes a setting, and a read-only layout only says where the field is.
 */
import React, { useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  canJump,
  groupMatches,
  searchSettings,
  suggestLabel,
  type SettingEntry,
  type SettingMatch,
} from '@learning-hub/core/designer/settings-index'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'

export function SettingsSearch({
  entries,
  readOnly = false,
  onJump,
}: {
  entries: readonly SettingEntry[]
  readOnly?: boolean
  onJump?: (match: SettingMatch) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const matches = useMemo(() => searchSettings(entries, query), [entries, query])
  const groups = useMemo(() => groupMatches(matches), [matches])
  const flat = matches
  const suggestion = query.length > 0 && matches.length === 0 ? suggestLabel(entries, query) : null

  const pick = (match: SettingMatch) => {
    if (!canJump(readOnly)) return
    onJump?.(match)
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
      setActive((at) => Math.min(at + 1, Math.max(flat.length - 1, 0)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((at) => Math.max(at - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const match = flat[active]
      if (match) pick(match)
    }
  }

  return (
    <div dir={dir} className="relative w-full max-w-sm" onKeyDown={onKeyDown}>
      <div className="flex items-center gap-2 rounded-xl bg-neutral-900/5 px-2 dark:bg-white/10">
        <Search aria-hidden className="h-4 w-4 shrink-0 text-tertiary" />
        <input
          ref={inputRef}
          value={query}
          role="combobox"
          aria-expanded={open}
          aria-controls="settings-search-results"
          aria-label={t('designer.search.label')}
          placeholder={t('designer.search.placeholder')}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          className="w-full bg-transparent py-1.5 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
        />
      </div>

      {open && query.length > 0 && (
        <div className="panel absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-2xl p-2 shadow-lg">
          <ul id="settings-search-results" role="listbox" aria-label={t('designer.search.results')}>
            {groups.map((group) => (
              <li key={group.widgetId}>
                <p className="px-2 py-1 text-[11px] font-medium tracking-wide text-tertiary uppercase">
                  {group.widgetTitle}
                </p>
                <ul>
                  {group.matches.map((match) => {
                    const index = flat.indexOf(match)
                    return (
                      <li
                        key={`${match.entry.widgetId}-${match.entry.fieldKey}`}
                        role="option"
                        aria-selected={index === active}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => pick(match)}
                        className={cx(
                          'flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-sm',
                          index === active
                            ? 'bg-neutral-900/[0.07] text-body dark:bg-white/10'
                            : 'text-secondary',
                          readOnly && 'cursor-default',
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate">
                          {match.entry.label}
                          {match.entry.section && (
                            <span className="ms-1 text-[11px] text-tertiary">
                              {match.entry.section}
                            </span>
                          )}
                        </span>
                        {readOnly && (
                          <span className="shrink-0 text-[11px] text-tertiary">
                            {t('designer.search.readOnly')}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))}
            {matches.length === 0 && (
              <li className="px-2 py-2 text-sm text-tertiary">
                {suggestion ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(suggestion.label)
                      setActive(0)
                    }}
                    className="text-start text-secondary underline decoration-dotted underline-offset-2"
                  >
                    {t('designer.search.didYouMean', { label: suggestion.label })}
                  </button>
                ) : (
                  t('designer.search.empty')
                )}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}

/** Rule 6: the field is highlighted for two seconds after the jump, still under reduced motion. */
export const JUMP_HIGHLIGHT_MS = 2000

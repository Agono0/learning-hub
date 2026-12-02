'use client'

/**
 * The database, view and property picker (DSG-601): a searchable popover that offers only what the
 * person can read, keyboard first, with a badge per row and the current choice in the footer. A
 * choice that has since gone or become unreadable says so and offers Rechoose instead of showing an
 * empty select. The picker only reads: it never creates a database, a view or a property.
 */
import React, { useMemo, useRef, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  optionBadge,
  pickerNeedsServer,
  pickerOptions,
  selectionState,
  type PickerKind,
  type PickerOption,
  type PickerScope,
} from '@learning-hub/core/designer/entity-picker'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'

export function EntityPicker({
  scope,
  options,
  selectedId,
  recents = [],
  label,
  onSelect,
}: {
  scope: PickerScope
  options: readonly PickerOption[]
  selectedId?: string
  recents?: readonly string[]
  label: string
  onSelect: (option: PickerOption) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const state = selectionState(options, selectedId)
  const chosen = options.find((option) => option.id === selectedId)
  const rows = useMemo(
    () => pickerOptions(options, scope, query, recents),
    [options, scope, query, recents],
  )
  const serverSearch = pickerNeedsServer(options.length)

  const start = () => {
    setOpen(true)
    setQuery('')
    setActive(0)
    requestAnimationFrame(() => inputRef.current?.focus())
  }
  const choose = (option: PickerOption) => {
    onSelect(option)
    setOpen(false)
  }
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((at) => Math.min(at + 1, Math.max(rows.length - 1, 0)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((at) => Math.max(at - 1, 0))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActive(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActive(Math.max(rows.length - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const row = rows[active]
      if (row) choose(row)
    }
  }

  return (
    <div dir={dir} className="flex items-center gap-1.5">
      <div className="relative min-w-0 flex-1">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={label}
          onClick={() => (open ? setOpen(false) : start())}
          className={cx(
            'flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-sm',
            state === 'unavailable' ? 'text-danger-text' : 'text-body',
            'bg-neutral-900/5 hover:bg-neutral-900/[0.08] focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:bg-white/10',
          )}
        >
          <span className="truncate">
            {state === 'unavailable'
              ? t('designer.entity.unavailable')
              : (chosen?.name ?? t('designer.entity.none'))}
          </span>
          <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-tertiary" />
        </button>

        {open && (
          <div
            className="panel absolute inset-x-0 top-full z-30 mt-1 rounded-2xl p-2 shadow-lg"
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-2 rounded-xl bg-neutral-900/5 px-2 dark:bg-white/10">
              <Search aria-hidden className="h-4 w-4 shrink-0 text-tertiary" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActive(0)
                }}
                placeholder={t('designer.entity.search')}
                aria-label={t('designer.entity.search')}
                className="w-full bg-transparent py-1.5 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
              />
            </div>
            <ul role="listbox" aria-label={label} className="mt-1 max-h-64 overflow-y-auto">
              {rows.map((option, index) => (
                <li
                  key={option.id}
                  role="option"
                  aria-selected={option.id === selectedId}
                  aria-current={index === active ? 'true' : undefined}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(option)}
                  className={cx(
                    'flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-sm',
                    index === active
                      ? 'bg-neutral-900/[0.07] text-body dark:bg-white/10'
                      : 'text-secondary',
                  )}
                >
                  <span className="min-w-0 flex-1 truncate" dir="auto">
                    {option.name}
                  </span>
                  <span className="shrink-0 rounded-md bg-neutral-900/5 px-1.5 py-0.5 text-[11px] text-tertiary dark:bg-white/10">
                    {optionBadge(option) === 'property.computed'
                      ? t('designer.entity.computed')
                      : option.kind === 'database'
                        ? t('designer.entity.database')
                        : option.kind === 'view'
                          ? t('designer.entity.view')
                          : t('designer.entity.property')}
                  </span>
                </li>
              ))}
              {rows.length === 0 && (
                <li className="px-2 py-2 text-sm text-tertiary">{t('designer.entity.empty')}</li>
              )}
            </ul>
            <div className="mt-1 flex items-center justify-between gap-2 border-t border-neutral-900/5 px-2 pt-1.5 dark:border-white/10">
              <span className="truncate text-[11px] text-tertiary">
                {t('designer.entity.selected')}: {chosen?.name ?? t('designer.entity.none')}
              </span>
              <span className="flex items-center gap-2">
                {serverSearch && (
                  <span className="text-[11px] text-tertiary">
                    {t('designer.entity.serverSearch')}
                  </span>
                )}
                {state === 'unavailable' && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(true)
                      start()
                    }}
                    className="rounded-lg bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger-text focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
                  >
                    {t('designer.entity.rechoose')}
                  </button>
                )}
              </span>
            </div>
          </div>
        )}
      </div>
      {state === 'unavailable' && !open && (
        <button
          type="button"
          onClick={start}
          className="shrink-0 rounded-xl bg-danger-soft px-2 py-1 text-xs font-medium text-danger-text focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
        >
          {t('designer.entity.rechoose')}
        </button>
      )}
    </div>
  )
}

export type { PickerKind }

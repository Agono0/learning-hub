'use client'

/**
 * Checklist block (spec 06.97, DSG-9700..DSG-9704).
 *
 * A calm list of items with a box at the start of each line. Ticking strikes the words and keeps
 * them readable; it never hides an item, never moves it and never shows a count. The block has no
 * due dates, owners, priorities or reminders, so the only controls here are the box, the words and
 * an add row.
 *
 * Reading order and direction come from the page: the box sits at the start of the line through
 * logical padding, so an Arabic page puts it on the right without a second layout.
 */
import React, { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { type Translator } from '@learning-hub/core/i18n'
import { checklistLabel, checklistProgress } from '@learning-hub/core/databases/checklist-value'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import { motionOK } from '@/lib/motion'
import '../pages-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export interface ChecklistItemView {
  id: string
  text: string
  checked: boolean
}

export interface ChecklistBlockProps {
  items: readonly ChecklistItemView[]
  /** Item cap from core (`CHECKLIST_MAX_ITEMS`); the block says so in one line at the cap. */
  max: number
  loading?: boolean
  readOnly?: boolean
  /** One line the app shows when a write was refused, for example at the cap. */
  error?: string | null
  onToggle?: (itemId: string, checked: boolean) => void
  /** Called with the item's new words when the user leaves the field or presses return. */
  onText?: (itemId: string, text: string) => void
  onEnter?: (itemId: string) => void
  /** Drag or Alt with an arrow key reorders the items; the list never leaves its block. */
  onMove?: (itemId: string, toIndex: number) => void
  onAdd?: () => void
}

export function ChecklistBlock({
  items,
  max,
  loading = false,
  readOnly = false,
  error = null,
  onToggle,
  onText,
  onEnter,
  onMove,
  onAdd,
}: ChecklistBlockProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const full = items.length >= max
  // The progress line is `core/databases/checklist-value`'s rule, in the reader's language.
  const progress = checklistProgress(
    items.map((item) => ({ id: item.id, text: item.text, done: item.checked })),
  )
  // The hook hands back a short code, so the line a user reads is copy in their own language.
  const errorLine =
    error === null
      ? null
      : error === 'full'
        ? t('designer.checklist.full', { max })
        : error === 'load'
          ? t('designer.checklist.loadFailed')
          : t('designer.checklist.writeFailed')

  return (
    <GlassPanel
      radius={18}
      className="w-full p-3 sm:p-4"
      aria-label={t('designer.checklist.label')}
      aria-busy={loading || undefined}
    >
      {!loading && items.length > 0 && (
        <p className="mb-2 px-1 text-xs tabular-nums text-tertiary" data-checklist-progress>
          {checklistLabel(progress, locale === 'ar' ? 'ar' : 'en')}
        </p>
      )}
      {loading ? (
        <div className="flex flex-col gap-2" aria-hidden>
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-2 px-1 py-1.5">
              <span className="h-5 w-5 shrink-0 animate-pulse rounded-md bg-neutral-200/70 dark:bg-(--hub-border)" />
              <span
                className="h-3 animate-pulse rounded-full bg-neutral-200/70 dark:bg-(--hub-border)"
                style={{ width: `${58 - row * 12}%` }}
              />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="px-1 py-2 text-sm text-secondary">{t('designer.checklist.empty')}</p>
      ) : (
        <ul className="flex flex-col">
          {items.map((item, index) => (
            <ChecklistRow
              key={item.id}
              item={item}
              index={index}
              readOnly={readOnly}
              onToggle={onToggle}
              onText={onText}
              onEnter={onEnter}
              onMove={onMove}
              t={t}
            />
          ))}
        </ul>
      )}

      {!loading && !readOnly && !full && (
        <button
          type="button"
          onClick={onAdd}
          className="mt-1 flex items-center gap-2 rounded-xl px-2 py-2 text-sm text-secondary transition-colors duration-200 hover:bg-neutral-900/5 hover:text-body focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5 [@media(pointer:coarse)]:min-h-11"
        >
          <Plus className="h-4 w-4" aria-hidden />
          {t('designer.checklist.addItem')}
        </button>
      )}

      {!loading && full && (
        <p className="mt-1 px-2 py-1 text-xs text-secondary">
          {t('designer.checklist.full', { max })}
        </p>
      )}
      {readOnly && items.length > 0 && (
        <p className="mt-1 px-2 py-1 text-xs text-secondary">{t('designer.checklist.readOnly')}</p>
      )}
      {errorLine && (
        <p role="alert" className="mt-1 px-2 py-1 text-xs text-danger-text">
          {errorLine}
        </p>
      )}
    </GlassPanel>
  )
}

interface RowProps {
  item: ChecklistItemView
  index: number
  readOnly: boolean
  onToggle?: (itemId: string, checked: boolean) => void
  onText?: (itemId: string, text: string) => void
  onEnter?: (itemId: string) => void
  onMove?: (itemId: string, toIndex: number) => void
  t: Translator['t']
}

function ChecklistRow({ item, index, readOnly, onToggle, onText, onEnter, onMove, t }: RowProps) {
  const [dragging, setDragging] = useState(false)
  // The words are local while the user types and are handed over on leave or on return, so one
  // edit is one write rather than one per keystroke.
  const [draft, setDraft] = useState(item.text)
  const [seen, setSeen] = useState(item.text)
  if (item.text !== seen) {
    setSeen(item.text)
    setDraft(item.text)
  }

  const commit = () => {
    if (draft !== item.text) onText?.(item.id, draft)
  }

  return (
    <li
      draggable={!readOnly}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/designer-item', String(index))
        event.dataTransfer.effectAllowed = 'move'
        setDragging(true)
      }}
      onDragEnd={() => setDragging(false)}
      onDragOver={(event) => {
        if (dragging) return
        event.preventDefault()
      }}
      onDrop={(event) => {
        event.preventDefault()
        const from = Number(event.dataTransfer.getData('text/designer-item'))
        if (!Number.isInteger(from) || from < 0) return
        if (from !== index) onMove?.(item.id, index)
      }}
      className={cx(
        'flex items-start gap-2 rounded-xl transition-colors duration-200 hover:bg-neutral-900/[0.03] dark:hover:bg-white/[0.04]',
        dragging && 'opacity-60',
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={item.checked}
        aria-label={t('designer.checklist.toggleLabel', { n: index + 1 })}
        disabled={readOnly}
        onClick={() => onToggle?.(item.id, !item.checked)}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none disabled:cursor-default sm:h-9 sm:w-9"
      >
        <span
          aria-hidden
          className={cx(
            'grid h-5 w-5 place-items-center rounded-[7px] border transition-colors duration-200',
            item.checked
              ? 'border-(--ac-mid) bg-(--ac-mid) text-white'
              : 'border-neutral-300 dark:border-(--hub-border)',
          )}
        >
          {item.checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </span>
      </button>
      <input
        id={`checklist-item-${item.id}`}
        type="text"
        value={draft}
        readOnly={readOnly}
        aria-label={t('designer.checklist.itemLabel', { n: index + 1 })}
        placeholder={t('designer.checklist.itemPlaceholder')}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onFocus={(event) => {
          // A phone keyboard covers half the screen: keep the item the user is typing in above it.
          event.currentTarget.scrollIntoView({
            block: 'center',
            behavior: motionOK() ? 'smooth' : 'auto',
          })
        }}
        onKeyDown={(event) => {
          if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
            event.preventDefault()
            onMove?.(item.id, index + (event.key === 'ArrowUp' ? -1 : 1))
            return
          }
          if (event.key !== 'Enter') return
          event.preventDefault()
          commit()
          onEnter?.(item.id)
        }}
        className={cx(
          'min-w-0 flex-1 bg-transparent py-2.5 text-sm text-start text-body outline-none placeholder:text-tertiary sm:py-2 focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)',
          item.checked && 'text-secondary line-through decoration-1',
        )}
      />
    </li>
  )
}

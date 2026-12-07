'use client'

/**
 * Dashboard switcher (DSG-007.1, DSG-007.3, DSG-008.1, DSG-008.2): one header control that lists the learner's
 * dashboards, offers the starter templates, and lets them duplicate, rename or delete what they are looking at.
 * The shipped dashboard is always an option, so the menu can never leave the page without a layout.
 *
 * The panel is portaled to document.body. Rendered inline inside the page header it sat in a lower stacking
 * context than the dashboard's widget cards, so the cards painted over the open menu. As a portal it is a fixed
 * layer above the page: it follows the trigger on scroll and resize, takes its writing direction from the
 * trigger's nearest [dir], closes on Escape or an outside click, and returns focus to the trigger.
 */
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Copy, LayoutTemplate, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { focusAfterDeletion } from '@learning-hub/core/platform-accessibility'
import { Button, TextField } from '@/ui'
import { cx } from '@/ui/cx'
import {
  duplicateName,
  freeName,
  templateChoices,
  type LayoutSummaryRow,
} from '@/lib/layout-switcher'
import '../dashboard-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

interface Anchor {
  top: number
  left: number
  right: number
  dir: 'ltr' | 'rtl'
}

export function LayoutSwitcher({
  layouts,
  activeId,
  t,
  disabled,
  error,
  onSwitch,
  onTemplate,
  onDuplicate,
  onRename,
  onDelete,
  onReset,
}: {
  layouts: readonly LayoutSummaryRow[]
  activeId: string | null
  t: T
  disabled?: boolean
  error?: string | null
  onSwitch: (id: string | null) => void
  onTemplate: (templateId: string, name: string) => void
  onDuplicate: (name: string) => void
  onRename: (name: string) => void
  onDelete: () => void
  onReset: () => void
}) {
  const [open, setOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [anchor, setAnchor] = useState<Anchor | null>(null)
  const [canPortal, setCanPortal] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => setCanPortal(true), [])

  const current = layouts.find((l) => l.id === activeId) ?? null
  const currentLabel = current
    ? current.name.trim() || t('designer.layout.untitled')
    : t('designer.layout.shipped')
  const templates = templateChoices(t)
  const names = layouts.map((l) => l.name)

  /** Fixed coordinates from the trigger, and the writing direction it inherits. */
  const place = useCallback(() => {
    const rect = trigger.current?.getBoundingClientRect()
    if (!rect) return
    const dirHost = trigger.current?.closest('[dir]')
    const direction =
      dirHost?.getAttribute('dir') ?? getComputedStyle(document.documentElement).direction ?? 'ltr'
    setAnchor({
      top: rect.bottom + 6,
      left: rect.left,
      right: Math.max(8, window.innerWidth - rect.right),
      dir: direction === 'rtl' ? 'rtl' : 'ltr',
    })
  }, [])

  // Reposition rather than close on scroll: the header scrolls away with the page, and a menu that
  // vanishes mid-scroll loses the learner's place in it.
  useLayoutEffect(() => {
    if (!open) {
      setAnchor(null)
      return
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])

  const close = useCallback((restore: boolean) => {
    setOpen(false)
    if (restore) trigger.current?.focus()
  }, [])

  // Outside click: the trigger and the portaled panel both count as inside.
  useEffect(() => {
    if (!open) return
    const pointer = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (wrap.current?.contains(target) || panel.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', pointer)
    return () => document.removeEventListener('pointerdown', pointer)
  }, [open])

  // Escape from anywhere, focus into the panel on open, and a clean slate for the inline editors.
  useEffect(() => {
    if (!open) {
      setRenaming(false)
      setConfirming(false)
      return
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    const first = panel.current?.querySelector<HTMLElement>('[data-autofocus]')
    first?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const panelNode = (
    <div
      id={id}
      ref={panel}
      role="dialog"
      dir={anchor?.dir ?? 'ltr'}
      aria-label={t('designer.layout.switcher.title')}
      style={
        anchor
          ? {
              top: anchor.top,
              ...(anchor.dir === 'rtl' ? { left: anchor.left } : { right: anchor.right }),
            }
          : undefined
      }
      className="fixed z-[60] w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/60 bg-white p-2 shadow-2xl dark:border-white/10 dark:bg-(--hub-panel)"
    >
      {error ? (
        <p
          dir="auto"
          role="alert"
          className="mb-2 rounded-lg bg-danger-soft px-2.5 py-2 text-xs text-danger-text"
        >
          {error}
        </p>
      ) : null}

      <h3 className="px-2 pt-1 pb-1 text-11 font-medium uppercase tracking-wide text-tertiary">
        {t('designer.layout.switcher.dashboards')}
      </h3>
      <ul className="space-y-0.5">
        <li>
          <button
            type="button"
            data-autofocus
            aria-current={activeId === null ? 'true' : undefined}
            onClick={() => {
              onSwitch(null)
              close(false)
            }}
            className={cx(
              'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)',
              activeId === null
                ? 'font-medium text-neutral-900 dark:text-neutral-100'
                : 'text-secondary',
            )}
          >
            <span className="min-w-0 flex-1 truncate">
              {t('designer.layout.shipped')}
              {activeId === null ? (
                <Check className="ms-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
              ) : null}
            </span>
          </button>
        </li>
        {layouts.map((layout) => (
          <li key={layout.id}>
            <button
              type="button"
              aria-current={layout.id === activeId ? 'true' : undefined}
              onClick={() => {
                onSwitch(layout.id)
                close(false)
              }}
              className={cx(
                'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)',
                layout.id === activeId
                  ? 'font-medium text-neutral-900 dark:text-neutral-100'
                  : 'text-secondary',
              )}
            >
              <span className="min-w-0 flex-1 truncate">
                {layout.name.trim() || t('designer.layout.untitled')}
                {layout.id === activeId ? (
                  <Check className="ms-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
                ) : null}
              </span>
              {/* A row from a server that predates the count, or any row built without one, used
                  to throw inside the plural formatter during render and blank the whole page: a
                  missing number took the dashboard down instead of the count going missing. */}
              {Number.isFinite(layout.items) ? (
                <span className="shrink-0 text-11 text-tertiary">
                  {t('designer.layout.switcher.items', { n: layout.items })}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>

      <h3 className="mt-2 px-2 pt-1 pb-1 text-11 font-medium uppercase tracking-wide text-tertiary">
        {t('designer.layout.switcher.templates')}
      </h3>
      <div className="grid grid-cols-2 gap-1">
        {templates.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() => {
              onTemplate(template.id, freeName(template.label, names))
              close(false)
            }}
            className="rounded-lg px-2.5 py-2 text-start text-sm text-secondary transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
          >
            {template.label}
          </button>
        ))}
      </div>

      <div className="mt-2 space-y-0.5 border-t border-neutral-200 dark:border-white/10 pt-2">
        {renaming ? (
          <div className="space-y-2 px-1 py-1">
            <TextField
              label={t('designer.layout.switcher.name')}
              value={draftName}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                setDraftName(event.target.value)
              }
              maxLength={80}
              autoFocus
            />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                className="px-3 py-1.5 text-sm"
                disabled={!draftName.trim()}
                onClick={() => {
                  onRename(draftName.trim())
                  setRenaming(false)
                }}
              >
                {t('designer.layout.switcher.renameSave')}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setRenaming(false)}>
                {t('designer.layout.switcher.cancel')}
              </Button>
            </div>
          </div>
        ) : confirming ? (
          <div className="space-y-2 px-1 py-1">
            <p className="text-sm text-secondary">
              {t('designer.layout.switcher.deleteBody', { name: currentLabel })}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  onDelete()
                  setConfirming(false)
                  // PLAT-762 and PLAT-915: the row that had focus is gone, so focus goes to the
                  // nearest stable landmark rather than to the body. The panel closes with the
                  // layout it was describing; the trigger it opened from is still there.
                  close(focusAfterDeletion() === 'nearest-landmark')
                }}
              >
                {t('designer.layout.switcher.deleteConfirm')}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
                {t('designer.layout.switcher.cancel')}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={!current}
              onClick={() => {
                onDuplicate(duplicateName(currentLabel, names))
                close(false)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-secondary transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2) disabled:opacity-40 [@media(pointer:coarse)]:min-h-11"
            >
              <Copy className="h-4 w-4 shrink-0" aria-hidden />
              {t('designer.layout.switcher.duplicate')}
            </button>
            <button
              type="button"
              disabled={!current}
              onClick={() => {
                setDraftName(currentLabel)
                setRenaming(true)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-secondary transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2) disabled:opacity-40 [@media(pointer:coarse)]:min-h-11"
            >
              <Pencil className="h-4 w-4 shrink-0" aria-hidden />
              {t('designer.layout.switcher.rename')}
            </button>
            <button
              type="button"
              disabled={!current}
              onClick={() => setConfirming(true)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-danger-text transition-colors hover:bg-danger-soft disabled:opacity-40 [@media(pointer:coarse)]:min-h-11"
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden />
              {t('designer.layout.switcher.delete')}
            </button>
            <button
              type="button"
              onClick={() => {
                onReset()
                close(false)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-secondary transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2) [@media(pointer:coarse)]:min-h-11"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden />
              {t('designer.layout.switcher.reset')}
            </button>
          </>
        )}
      </div>
    </div>
  )

  return (
    // min-w-0 lets this wrapper shrink as a flex item. Without it the wrapper took its content
    // width, so the trigger's max-w-full resolved against a box already wider than the phone row
    // and the page scrolled sideways (#2240).
    <div ref={wrap} className="relative min-w-0 max-w-full">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={t('designer.layout.switcher.open', { name: currentLabel })}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault()
            setOpen(true)
          }
        }}
        className="btn-ghost inline-flex min-h-[44px] min-w-0 max-w-full items-center gap-1.5 sm:max-w-[14rem]"
      >
        <LayoutTemplate className="h-4 w-4 shrink-0" aria-hidden />
        {/* min-w-0 is what lets the label shrink: without it a flex child keeps its content width,
            so a long dashboard name grew the button and pushed the page sideways instead of
            ellipsising inside the row. */}
        <span className="min-w-0 truncate">{currentLabel}</span>
        <ChevronDown
          className={cx(
            'h-3.5 w-3.5 shrink-0 opacity-60 transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden
        />
      </button>

      {open && canPortal ? createPortal(panelNode, document.body) : null}
    </div>
  )
}

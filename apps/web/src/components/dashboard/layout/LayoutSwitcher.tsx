'use client'

/**
 * Dashboard switcher (DSG-007.1, DSG-007.3, DSG-008.1, DSG-008.2): one header control that lists the learner's
 * dashboards, offers the starter templates, and lets them duplicate, rename or delete what they are looking at.
 * The shipped dashboard is always an option, so the menu can never leave the page without a layout. Everything is
 * reachable from the keyboard: the trigger opens the panel, Escape closes it, and the lists are real buttons.
 */
import React, { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, LayoutTemplate, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { Button, TextField } from '@/ui'
import { cx } from '@/ui/cx'
import { duplicateName, templateChoices, type LayoutSummaryRow } from '@/lib/layout-switcher'

type T = (key: string, params?: Record<string, string | number>) => string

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
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()

  const current = layouts.find((l) => l.id === activeId) ?? null
  const currentLabel = current ? current.name.trim() || t('designer.layout.untitled') : t('designer.layout.shipped')
  const templates = templateChoices(t)
  const names = layouts.map((l) => l.name)

  useEffect(() => {
    if (!open) return
    const pointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrap.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', pointer)
    return () => document.removeEventListener('pointerdown', pointer)
  }, [open])

  useEffect(() => {
    if (!open) {
      setRenaming(false)
      setConfirming(false)
    } else {
      const first = panel.current?.querySelector<HTMLElement>('[data-autofocus]')
      first?.focus()
    }
  }, [open])

  const close = (restore = true) => {
    setOpen(false)
    if (restore) trigger.current?.focus()
  }

  return (
    <div
      ref={wrap}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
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
        className="btn-ghost inline-flex min-h-[44px] max-w-[14rem] items-center gap-1.5"
      >
        <LayoutTemplate className="h-4 w-4 shrink-0" aria-hidden />
        <span className="truncate">{currentLabel}</span>
        <ChevronDown className={cx('h-3.5 w-3.5 shrink-0 opacity-60 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div
          id={id}
          ref={panel}
          role="dialog"
          aria-label={t('designer.layout.switcher.title')}
          className="absolute end-0 z-50 mt-1.5 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/60 bg-white p-2 shadow-2xl dark:border-white/10 dark:bg-neutral-900"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              close()
            }
          }}
        >
          {error ? (
            <p role="alert" className="mb-2 rounded-lg bg-danger-soft px-2.5 py-2 text-xs text-danger-text">
              {error}
            </p>
          ) : null}

          <h3 className="px-2 pt-1 pb-1 text-[11px] font-medium uppercase tracking-wide text-tertiary">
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
                  'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm transition-colors hover:bg-(--hub-panel-2)',
                  activeId === null ? 'font-medium text-neutral-900 dark:text-neutral-100' : 'text-secondary',
                )}
              >
                <Check className={cx('h-4 w-4 shrink-0', activeId !== null && 'opacity-0')} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{t('designer.layout.shipped')}</span>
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
                    'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm transition-colors hover:bg-(--hub-panel-2)',
                    layout.id === activeId ? 'font-medium text-neutral-900 dark:text-neutral-100' : 'text-secondary',
                  )}
                >
                  <Check className={cx('h-4 w-4 shrink-0', layout.id !== activeId && 'opacity-0')} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{layout.name.trim() || t('designer.layout.untitled')}</span>
                  <span className="shrink-0 text-[11px] text-tertiary">{t('designer.layout.switcher.items', { n: layout.items })}</span>
                </button>
              </li>
            ))}
          </ul>

          <h3 className="mt-2 px-2 pt-1 pb-1 text-[11px] font-medium uppercase tracking-wide text-tertiary">
            {t('designer.layout.switcher.templates')}
          </h3>
          <div className="grid grid-cols-2 gap-1">
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => {
                  onTemplate(template.id, duplicateName(template.label, names))
                  close(false)
                }}
                className="rounded-lg px-2.5 py-2 text-start text-sm text-secondary transition-colors hover:bg-(--hub-panel-2)"
              >
                {template.label}
              </button>
            ))}
          </div>

          <div className="mt-2 space-y-0.5 border-t border-white/10 pt-2">
            {renaming ? (
              <div className="space-y-2 px-1 py-1">
                <TextField
                  label={t('designer.layout.switcher.name')}
                  value={draftName}
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) => setDraftName(event.target.value)}
                  maxLength={80}
                  autoFocus
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                   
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
                <p className="text-sm text-secondary">{t('designer.layout.switcher.deleteBody', { name: currentLabel })}</p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                   
                    variant="danger"
                    onClick={() => {
                      onDelete()
                      setConfirming(false)
                      close(false)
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
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-secondary transition-colors hover:bg-(--hub-panel-2) disabled:opacity-40"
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
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-secondary transition-colors hover:bg-(--hub-panel-2) disabled:opacity-40"
                >
                  <Pencil className="h-4 w-4 shrink-0" aria-hidden />
                  {t('designer.layout.switcher.rename')}
                </button>
                <button
                  type="button"
                  disabled={!current}
                  onClick={() => setConfirming(true)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-danger-text transition-colors hover:bg-danger-soft disabled:opacity-40"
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
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-secondary transition-colors hover:bg-(--hub-panel-2)"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" aria-hidden />
                  {t('designer.layout.switcher.reset')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

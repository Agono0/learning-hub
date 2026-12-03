'use client'

import React, { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'
import { FocusTrap } from './FocusTrap'
import { lockOverlayScroll } from '../lib/overlay-lifecycle'
import { inertBackground, type InertTarget } from '../lib/overlay-inert'

export interface SheetProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  /** Sticky footer (primary actions). */
  footer?: ReactNode
  closeLabel?: string
  dir?: 'ltr' | 'rtl' | 'auto'
}

/**
 * Responsive dialog: a bottom sheet on phones, a centered modal from `md` up.
 * Escape and backdrop close it; body scroll is locked through the shared
 * reference-counted lock; focus moves into the dialog on open and returns to the
 * opener on close; and the page behind it is inert while it is open, so a screen
 * reader's virtual cursor stays inside the dialog instead of walking the page
 * underneath (`FocusTrap` alone keeps the Tab key in but leaves the background
 * readable, which is what `<Modal>` already fixed for modals).
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  closeLabel = 'Close',
  dir,
}: SheetProps) {
  const titleId = useId()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (open) return lockOverlayScroll(document)
  }, [open])

  // Background inertness (spec 16.76 UIC-001 gap 4): the focus trap keeps the Tab key inside, this
  // keeps a screen reader's virtual cursor inside too. The sheet is not portaled, so the background
  // is the siblings along its ancestor chain - see src/lib/overlay-inert.ts.
  useEffect(() => {
    if (!open) return
    const node = rootRef.current
    if (!node) return
    const body = node.ownerDocument.body as unknown as InertTarget
    return inertBackground(node as unknown as InertTarget, body)
  }, [open])

  if (!open) return null
  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      dir={dir}
    >
      <div
        aria-hidden="true"
        className="sheet-backdrop absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <FocusTrap
        active={open}
        onEscape={onClose}
        className="sheet-panel relative flex max-h-[90dvh] w-full flex-col rounded-t-[28px] border-neutral-200 bg-white outline-none md:max-w-lg md:rounded-[28px] dark:border-(--hub-border) dark:bg-(--hub-panel)"
        style={{ borderWidth: 'var(--clay-border)' }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3 dark:border-(--hub-border)">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          <IconButton label={closeLabel} onClick={onClose} className="rounded-full">
            <X className="h-5 w-5" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 dark:border-(--hub-border)">
            {footer}
          </div>
        )}
      </FocusTrap>
    </div>
  )
}

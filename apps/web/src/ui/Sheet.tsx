'use client'

import React, { useEffect, useId } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'
import { FocusTrap } from './FocusTrap'
import { lockOverlayScroll } from '../lib/overlay-lifecycle'

export interface SheetProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  /** Sticky footer (primary actions). */
  footer?: ReactNode
  closeLabel?: string
  dir?: 'ltr' | 'rtl' | 'auto'
  /**
   * Show a grabber at the top edge on phones. A bottom sheet with a wrapped title and no handle
   * reads as a card that got stuck; off by default so existing sheets are unchanged.
   */
  showHandle?: boolean
}

/**
 * Responsive dialog: a bottom sheet on phones, a centered modal from `md` up.
 * Escape and backdrop close it; body scroll is locked; focus moves into the
 * dialog on open and returns to the opener on close.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  closeLabel = 'Close',
  dir,
  showHandle = false,
}: SheetProps) {
  const titleId = useId()
  useEffect(() => {
    if (open) return lockOverlayScroll(document)
  }, [open])

  if (!open) return null
  return (
    <div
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
        {showHandle ? (
          <div
            aria-hidden="true"
            className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-neutral-300 md:hidden dark:bg-neutral-600"
          />
        ) : null}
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

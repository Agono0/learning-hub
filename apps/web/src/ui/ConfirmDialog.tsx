'use client'

import React, { useRef } from 'react'
import { Modal } from './Modal'
import { Button } from './Button'

export interface ConfirmDialogProps {
  /** Whether the dialog is open and rendered. */
  open: boolean
  /** The question the person is answering; becomes the dialog title and its accessible name. */
  title: string
  /** Optional second line, wired to aria-describedby. */
  description?: string
  /** Label of the button that performs the action. */
  confirmLabel: string
  /** Label of the button that dismisses without acting. */
  cancelLabel: string
  /** Renders the confirm button as destructive. */
  destructive?: boolean
  /** Disables the confirm button while the action runs. */
  pending?: boolean
  /** Writing direction of the dialog, for locales that read right to left. */
  dir?: 'ltr' | 'rtl' | 'auto'
  onConfirm: () => void
  onCancel: () => void
}

/**
 * ConfirmDialog: the app's one confirmation surface (ui-design-signature §3.4).
 *
 * A thin layer over Modal with role="alertdialog". Escape and Cancel dismiss, a backdrop click
 * does not, and focus starts on Cancel so a keyboard user cannot destroy something on the way in.
 * Callers pass their own localized labels: this owns the behaviour, not the copy.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive,
  pending,
  dir,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement | null>(null)

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      role="alertdialog"
      size="sm"
      dir={dir}
      initialFocusRef={cancelRef}
      dismissOnBackdrop={false}
      footer={
        <>
          <button ref={cancelRef} type="button" className="btn-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            loading={pending}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}

'use client'

/**
 * Calm confirmation gate that replaces `window.confirm` (design law §2.4: no
 * browser-native alert/confirm). Usage:
 *
 * ```
 * const { ask, confirmDialog } = useConfirm()
 * if (!(await ask({ title: 'Delete this view?', destructive: true }))) return
 * ...
 * return <>{...}{confirmDialog}</>
 * ```
 *
 * `ask()` resolves true on the action button and false on cancel or Escape.
 * A second call while one is open resolves the earlier one with false, so a
 * promise never hangs. Labels default to English; callers with i18n pass their
 * own `confirmLabel` and `cancelLabel`.
 */

import React, { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './alert-dialog'

export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void
}

export function useConfirm(): {
  ask: (options: ConfirmOptions) => Promise<boolean>
  confirmDialog: ReactNode
} {
  const [pending, setPending] = useState<Pending | null>(null)
  const ref = useRef<Pending | null>(null)

  const settle = useCallback((ok: boolean) => {
    const p = ref.current
    ref.current = null
    setPending(null)
    p?.resolve(ok)
  }, [])

  const ask = useCallback((options: ConfirmOptions) => {
    ref.current?.resolve(false)
    return new Promise<boolean>((resolve) => {
      const p = { ...options, resolve }
      ref.current = p
      setPending(p)
    })
  }, [])

  // Unmounting with a question open answers it "no" so callers never hang.
  useEffect(
    () => () => {
      ref.current?.resolve(false)
      ref.current = null
    },
    [],
  )

  const confirmDialog = (
    <AlertDialog open={pending !== null} onOpenChange={(open) => !open && settle(false)}>
      <AlertDialogContent title={pending?.title ?? ''}>
        <AlertDialogHeader>
          <AlertDialogTitle>{pending?.title}</AlertDialogTitle>
          {pending?.description ? (
            <AlertDialogDescription>{pending.description}</AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => settle(false)}>
            {pending?.cancelLabel ?? 'Cancel'}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={pending?.destructive ? 'destructive' : undefined}
            onClick={() => settle(true)}
          >
            {pending?.confirmLabel ?? 'Confirm'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
  return { ask, confirmDialog }
}

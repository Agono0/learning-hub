'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { CALM_SCREENS_ID, visibleToastIds } from '@learning-hub/core/cognitive/preferences-S6-U'
import { WRITE_FAILED_EVENT, type WriteFailedDetail } from '@/lib/write-failure'
import { cx } from './cx'
import { IconButton } from './IconButton'
import { Button } from './Button'
import {
  TOAST_RESTART_MS,
  isActionShortcut,
  resolveToastDuration,
} from '@learning-hub/core/confirm/a11y'

export type ToastTone = 'neutral' | 'success' | 'warning' | 'danger'

export interface ToastInput {
  title: string
  description?: string
  tone?: ToastTone
  durationMs?: number
  /**
   * Something to do about the message (spec 17.44 ORB-007 rule 2), such as Undo on a capture
   * confirmation. A toast with an action lives at least ten seconds and pauses while it is hovered or
   * focused, because a choice that disappears is not a choice.
   */
  action?: { label: string; onSelect: () => void }
}

interface ToastRecord extends Omit<ToastInput, 'durationMs'> {
  id: number
  tone: ToastTone
  /** Resolved by `resolveToastDuration`; 0 means it never expires on its own. */
  durationMs: number
}

interface ToastContextValue {
  toast: (input: ToastInput | string) => void
  dismiss: (id: number) => void
}

const noopContext: ToastContextValue = {
  toast: () => undefined,
  dismiss: () => undefined,
}

const ToastContext = createContext<ToastContextValue>(noopContext)

const TONE_STYLES: Record<ToastTone, string> = {
  neutral:
    'border-neutral-200 bg-white text-neutral-900 dark:border-(--hub-border) dark:bg-(--hub-panel) dark:text-neutral-100',
  success:
    'border-emerald-500/30 bg-white text-neutral-900 dark:border-emerald-500/30 dark:bg-(--hub-panel-2) dark:text-emerald-100',
  warning:
    'border-amber-500/30 bg-white text-neutral-900 dark:border-amber-500/30 dark:bg-(--hub-panel-2) dark:text-amber-100',
  danger:
    'border-rose-500/35 bg-white text-neutral-900 dark:border-rose-500/35 dark:bg-(--hub-panel-2) dark:text-rose-100',
}

function ToneIcon({ tone }: { tone: ToastTone }) {
  if (tone === 'success')
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success-text" />
  if (tone === 'danger' || tone === 'warning')
    return (
      <AlertCircle
        className={cx(
          'h-4 w-4 shrink-0',
          tone === 'danger' ? 'text-danger-text' : 'text-status-warning-text',
        )}
      />
    )
  return <Info className="h-4 w-4 shrink-0 text-ac-text" />
}

/**
 * Calm, mobile-safe toast notifications replacing browser `window.alert()`.
 * Clears the phone bottom tab bar automatically via bottom offset.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastRecord[]>([])
  // Toasts marked for removal play the exit transition before unmounting
  // (motion law: exits collapse instead of vanishing).
  const [leaving, setLeaving] = useState<Set<number>>(() => new Set())
  const seqRef = useRef(1)
  // One timer per toast, so hovering or focusing one can stop its clock without touching the others.
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: number) => {
    // Dismissing by hand or by the action stops the clock too, or the toast would be removed twice.
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setLeaving((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      setTimeout(() => {
        setItems((list) => list.filter((item) => item.id !== id))
        setLeaving((cur) => {
          const done = new Set(cur)
          done.delete(id)
          return done
        })
      }, 180)
      return next
    })
  }, [])

  /** Start (or restart) one toast's countdown. A toast with no duration never gets a timer. */
  const arm = useCallback(
    (id: number, ms: number) => {
      const existing = timers.current.get(id)
      if (existing) clearTimeout(existing)
      if (ms <= 0) {
        timers.current.delete(id)
        return
      }
      timers.current.set(
        id,
        setTimeout(() => {
          timers.current.delete(id)
          dismiss(id)
        }, ms),
      )
    },
    [dismiss],
  )

  const toast = useCallback((input: ToastInput | string) => {
    const normalized: ToastInput = typeof input === 'string' ? { title: input } : input
    const id = seqRef.current++
    const tone = normalized.tone ?? 'neutral'
    const record: ToastRecord = {
      id,
      title: normalized.title,
      description: normalized.description,
      tone,
      durationMs: resolveToastDuration({
        durationMs: normalized.durationMs,
        hasAction: !!normalized.action,
        tone,
      }),
      ...(normalized.action ? { action: normalized.action } : {}),
    }
    setItems((prev) => [...prev.slice(-3), record])
    // The clock starts when the toast is drawn (see the effect below), so a toast that waits its
    // turn under calm screens is not gone before anyone saw it.
  }, [])

  // Calm screens (SET-3): one toast at a time, the rest wait. Off, everything shows as before.
  const calm = useStoredSetting<boolean>(CALM_SCREENS_ID) === true
  const shownIds = useMemo(() => new Set(visibleToastIds(items, calm)), [items, calm])
  const shown = useMemo(() => items.filter((item) => shownIds.has(item.id)), [items, shownIds])

  // A toast's clock starts once, the first time it is drawn.
  const started = useRef<Set<number>>(new Set())
  useEffect(() => {
    for (const item of shown) {
      if (started.current.has(item.id)) continue
      started.current.add(item.id)
      arm(item.id, item.durationMs)
    }
  }, [shown, arm])

  // A write that did not land reaches the person from wherever it happened
  // (reportWriteFailure), not only from the page that owns the mutation.
  useEffect(() => {
    const onWriteFailed = (event: Event) => {
      const detail = (event as CustomEvent<WriteFailedDetail>).detail
      if (detail?.notice) toast({ ...detail.notice, durationMs: 6000 })
    }
    window.addEventListener(WRITE_FAILED_EVENT, onWriteFailed)
    return () => window.removeEventListener(WRITE_FAILED_EVENT, onWriteFailed)
  }, [toast])
  // Alt+Z runs the newest action a toast is offering, so a keyboard user does not have to tab through
  // the page before the confirmation expires (ORB-007 rule 5). The listener is passive and never
  // prevents typing, because it only claims Alt+Z with no other modifier.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isActionShortcut(event)) return
      const newest = [...shown].reverse().find((item) => item.action)
      if (!newest?.action) return
      event.preventDefault()
      newest.action.onSelect()
      dismiss(newest.id)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shown, dismiss])

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed end-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[70] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 md:bottom-5 print:hidden"
      >
        {shown.map((item) => (
          <div
            key={item.id}
            role={item.tone === 'danger' ? 'alert' : 'status'}
            // A toast with an action stops its clock while the pointer or the keyboard focus is inside
            // it, and gets a fresh four seconds when they leave (ORB-007 rule 3).
            onMouseEnter={() => arm(item.id, 0)}
            onMouseLeave={() => arm(item.id, TOAST_RESTART_MS)}
            onFocus={() => arm(item.id, 0)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                arm(item.id, TOAST_RESTART_MS)
              }
            }}
            className={cx(
              'pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-lg backdrop-blur',
              // enter: fade + 12px rise; exit: quick fade + slight settle
              'animate-fade-in-up motion-reduce:animate-none',
              leaving.has(item.id) &&
                'translate-y-1 scale-[0.98] opacity-0 transition-[opacity,transform] duration-(--duration-fast) ease-(--ease-exit) motion-reduce:transition-none',
              TONE_STYLES[item.tone],
            )}
          >
            <div className="mt-0.5">
              <ToneIcon tone={item.tone} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-medium leading-snug">{item.title}</div>
              {item.description && (
                <div className="mt-0.5 text-xs text-tertiary dark:text-faint">
                  {item.description}
                </div>
              )}
            </div>
            {item.action && (
              <Button
                variant="ghost"
                className="min-h-11 shrink-0 px-2 text-xs"
                onClick={() => {
                  item.action?.onSelect()
                  dismiss(item.id)
                }}
              >
                {item.action.label}
              </Button>
            )}
            <IconButton
              label="Dismiss notification"
              onClick={() => dismiss(item.id)}
              className="-m-1 rounded-md"
            >
              <X className="h-3.5 w-3.5" />
            </IconButton>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}

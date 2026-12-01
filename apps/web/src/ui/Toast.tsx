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
import { WRITE_FAILED_EVENT, type WriteFailedDetail } from '@/lib/write-failure'
import { cx } from './cx'
import { IconButton } from './IconButton'

export type ToastTone = 'neutral' | 'success' | 'warning' | 'danger'

export interface ToastInput {
  title: string
  description?: string
  tone?: ToastTone
  durationMs?: number
}

interface ToastRecord extends ToastInput {
  id: number
  tone: ToastTone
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

  const dismiss = useCallback((id: number) => {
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

  const toast = useCallback(
    (input: ToastInput | string) => {
      const normalized: ToastInput = typeof input === 'string' ? { title: input } : input
      const id = seqRef.current++
      const record: ToastRecord = {
        id,
        title: normalized.title,
        description: normalized.description,
        tone: normalized.tone ?? 'neutral',
        durationMs: normalized.durationMs ?? 4200,
      }
      setItems((prev) => [...prev.slice(-3), record])
      if ((record.durationMs ?? 4200) > 0) {
        setTimeout(() => dismiss(id), record.durationMs ?? 4200)
      }
    },
    [dismiss],
  )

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

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[70] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 md:bottom-5 print:hidden"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role={item.tone === 'danger' ? 'alert' : 'status'}
            className={cx(
              'pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-lg backdrop-blur',
              // enter: fade + 12px rise; exit: quick fade + slight settle
              'animate-fade-in-up',
              leaving.has(item.id) &&
                'translate-y-1 scale-[0.98] opacity-0 transition-[opacity,transform] duration-(--duration-fast) ease-(--ease-exit)',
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

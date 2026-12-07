'use client'

/**
 * ErrorBoundary — crash containment for widget-sized subtrees.
 *
 * A rendering crash in one card (bad plugin data, a HUD edge case) must not
 * blank the whole page: this boundary renders the kit's Callout with the
 * classified copy from `@learning-hub/core/errors` plus a Try-again button
 * (resets the boundary; the subtree remounts cleanly). Used by the dashboard
 * renderer around every widget and available anywhere a third-party surface
 * renders.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { classifyError, type AppError } from '@learning-hub/core/errors'
import { Callout } from '@/ui/Feedback'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button } from '@/ui/Button'

interface Props {
  children: ReactNode
  /** What crashed — shown so the user knows WHICH part failed. */
  label: string
  /** Called on every crash (telemetry/log seam; never throws). */
  onError?: (error: AppError, info: ErrorInfo) => void
  /**
   * When this value changes while the boundary shows a crash, the boundary
   * clears the error and tries the subtree again (new data may render fine).
   * It does not touch the retry counter, so a payload that keeps crashing
   * cannot loop faster than the owner changes the key.
   */
  resetKey?: unknown
}

/** Retries offered before the boundary asks for a page reload. */
export const MAX_QUICK_RESETS = 2
/** A subtree that renders cleanly this long earns its retries back. */
export const RESET_DECAY_MS = 60_000

/** Whether the "Try again" button may be shown. */
export function canOfferRetry(attempts: number, canRetry: boolean): boolean {
  return canRetry && attempts < MAX_QUICK_RESETS
}

/** True when the boundary should clear its error because the owner's key moved. */
export function shouldResetOnKeyChange(prev: unknown, next: unknown, hasError: boolean): boolean {
  return hasError && !Object.is(prev, next)
}

interface State {
  error: AppError | null
  /** Render-cycle counter to detect repeated crashes (avoids a reset loop). */
  attempts: number
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, attempts: 0 }
  private decayTimer: ReturnType<typeof setTimeout> | null = null

  componentDidUpdate(prev: Props, prevState: State) {
    if (shouldResetOnKeyChange(prev.resetKey, this.props.resetKey, this.state.error !== null)) {
      this.setState({ error: null })
      return
    }
    // Back to rendering cleanly after a retry: start the decay clock.
    if (prevState.error !== null && this.state.error === null && this.state.attempts > 0) {
      this.clearDecay()
      this.decayTimer = setTimeout(() => this.setState({ attempts: 0 }), RESET_DECAY_MS)
    }
    if (this.state.error !== null) this.clearDecay()
  }

  componentWillUnmount() {
    this.clearDecay()
  }

  private clearDecay() {
    if (this.decayTimer) clearTimeout(this.decayTimer)
    this.decayTimer = null
  }

  static getDerivedStateFromError(err: unknown): Partial<State> {
    return {
      error: classifyError(err, {
        online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
      }),
    }
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    const classified = classifyError(err, {
      online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
    })
    // Full detail to the console (never to the headline): stack + component stack.
    console.error(`[ErrorBoundary] ${this.props.label} crashed:`, err, info.componentStack)
    try {
      this.props.onError?.(classified, info)
    } catch {
      /* telemetry must never crash the crash handler */
    }
  }

  private reset = () => {
    // After 2 quick resets of the SAME subtree, stop offering retry — a
    // persistent crash needs a reload, not a loop.
    if (this.state.attempts >= MAX_QUICK_RESETS) return
    this.setState((s) => ({ error: null, attempts: s.attempts + 1 }))
  }

  render() {
    const { error, attempts } = this.state
    if (!error) return this.props.children

    return (
      <div role="alert" className="space-y-2">
        <CrashCallout
          label={this.props.label}
          error={error}
          attempts={attempts}
          onReset={this.reset}
          onReload={() => window.location.reload()}
        />
      </div>
    )
  }
}

/**
 * The crash sentence in the reader's language. A class component cannot call a hook, so the body of
 * the boundary is a function component: it says which part failed (the caller's translated label),
 * what the failure was (the taxonomy's own title for the code), and what to do (the same taxonomy's
 * recovery sentence), plus the two actions. All five strings come from the `s4.el.failure.*` family,
 * whose English values are core's `COPY` sentences character for character.
 */
function CrashCallout({
  label,
  error,
  attempts,
  onReset,
  onReload,
}: {
  label: string
  error: AppError
  attempts: number
  onReset: () => void
  onReload: () => void
}) {
  const { t } = useAppTranslator()
  return (
    <>
      <Callout tone="danger" title={`${label}: ${t(`s4.el.failure.title.${error.code}`)}`}>
        {t(`s4.el.failure.recovery.${error.code}`)}
      </Callout>
      {canOfferRetry(attempts, error.canRetry) && (
        <Button
          variant="secondary"
          icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden />}
          onClick={onReset}
        >
          {t('s4.el.failure.retry')}
        </Button>
      )}
      {attempts >= MAX_QUICK_RESETS && (
        <Button
          variant="ghost"
          icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden />}
          onClick={onReload}
        >
          {t('s4.el.failure.reload')}
        </Button>
      )}
      <p className="flex items-center gap-1.5 text-xs text-tertiary">
        <AlertTriangle className="h-3 w-3" aria-hidden />
        {error.code !== 'unknown'
          ? t('s4.el.failure.problemCode', { code: error.code })
          : t('s4.el.failure.reportIfRepeats')}
      </p>
    </>
  )
}

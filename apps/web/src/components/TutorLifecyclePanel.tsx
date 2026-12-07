'use client'

/**
 * A tutor stopping and returning (spec SOC-1106). Stopping is one action with one line of what it
 * does: the windows clear and the requests waiting on the tutor are declined with a stated reason,
 * while every session already held stays as it is. Returning needs a window set again, so the panel
 * says that instead of restoring the old ones silently. Logical CSS and dir mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Button, Panel } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9d-tutor-lifecycle'

export const LIFECYCLE_KEYS = [
  'l9.lifecycle.title',
  'l9.lifecycle.intro',
  'l9.lifecycle.stop',
  'l9.lifecycle.resume',
  'l9.lifecycle.resumeHint',
  'l9.lifecycle.blockTitle',
  'l9.lifecycle.blockHint',
  'l9.lifecycle.blockHandle',
  'l9.lifecycle.block',
  'l9.lifecycle.unblock',
  'l9.lifecycle.blockEmpty',
] as const

export const LIFECYCLE_ERROR_KEYS: Record<string, string> = {
  not_a_tutor: 'l9.lifecycle.err.notTutor',
  no_windows: 'l9.lifecycle.err.noWindows',
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function lifecycleErrorKey(code: unknown): string {
  return (typeof code === 'string' && LIFECYCLE_ERROR_KEYS[code]) || 'l9.lifecycle.err.generic'
}

interface ProfileShape {
  paused?: boolean
}

export function TutorLifecycle({
  locale,
  paused,
  declinedCount,
  busy,
  error,
  loadError,
  onRetryLoad,
  blocked,
  handle,
  onHandle,
  onBlock,
  onUnblock,
  onStop,
  onResume,
}: {
  locale: string
  paused: boolean
  declinedCount?: number
  busy: boolean
  error: string | null
  /** The lifecycle read failed. Unknown is not "not paused", so the panel says so instead. */
  loadError?: unknown
  onRetryLoad?: () => void
  blocked: string[]
  handle: string
  onHandle: (value: string) => void
  onBlock: () => void
  onUnblock: (learner: string) => void
  onStop: () => void
  onResume: () => void
}) {
  const t = useAppTranslator(locale)
  return (
    <Panel className="space-y-2 rounded-3xl" dir={t.dir} data-testid="tutor-lifecycle">
      <h2 className="text-base font-semibold">{t.t('l9.lifecycle.title')}</h2>
      <p className="text-xs text-faint">{t.t('l9.lifecycle.intro')}</p>
      {loadError ? (
        <LocalizedLoadFailure
          error={loadError}
          what={t.t('l9.lifecycle.title')}
          onRetry={onRetryLoad}
        />
      ) : paused ? (
        <>
          <p role="status" className="text-sm" data-testid="lifecycle-stopped">
            {t.t('l9.lifecycle.stopped', { count: declinedCount ?? 0 })}
          </p>
          <p className="text-xs text-faint">{t.t('l9.lifecycle.resumeHint')}</p>
          <Button type="button" variant="secondary" disabled={busy} onClick={onResume}>
            {t.t('l9.lifecycle.resume')}
          </Button>
        </>
      ) : (
        <Button type="button" variant="secondary" disabled={busy} onClick={onStop}>
          {t.t('l9.lifecycle.stop')}
        </Button>
      )}
      <div className="space-y-2 border-t border-neutral-200 dark:border-white/10 pt-2">
        <h3 className="text-sm font-medium">{t.t('l9.lifecycle.blockTitle')}</h3>
        <p className="text-xs text-faint">{t.t('l9.lifecycle.blockHint')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-xs text-faint">
            {t.t('l9.lifecycle.blockHandle')}
            <input
              value={handle}
              onChange={(e) => onHandle(e.target.value)}
              className="block rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <Button type="button" variant="secondary" disabled={busy} onClick={onBlock}>
            {t.t('l9.lifecycle.block')}
          </Button>
        </div>
        {blocked.length === 0 ? (
          <p className="text-xs text-faint">{t.t('l9.lifecycle.blockEmpty')}</p>
        ) : (
          <ul className="space-y-1 text-sm" data-testid="blocked-list">
            {blocked.map((learner) => (
              <li key={learner} className="flex items-center gap-2">
                <span dir="auto">{learner}</span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => onUnblock(learner)}
                >
                  {t.t('l9.lifecycle.unblock')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-xs" data-testid="lifecycle-error">
          {t.t(error)}
        </p>
      ) : null}
    </Panel>
  )
}

export function TutorLifecyclePanel({ alias, locale }: { alias: string; locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const [paused, setPaused] = useState(false)
  const [declinedCount, setDeclinedCount] = useState<number | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [blocked, setBlocked] = useState<string[]>([])
  const [handle, setHandle] = useState('')
  const [loadError, setLoadError] = useState<unknown>(null)

  const load = useCallback(() => {
    setLoadError(null)
    apiGet<{ profile: ProfileShape | null }>('/api/social/tutors')
      .then((r) => setPaused(Boolean(r.profile?.paused)))
      .catch((e) => setLoadError(e))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const act = useCallback(
    async (action: 'stop' | 'resume') => {
      setBusy(true)
      setError(null)
      try {
        const res = await apiSend<{ declinedCount?: number; profile: ProfileShape | null }>(
          '/api/social/tutors',
          'POST',
          { action, alias },
        )
        setPaused(Boolean(res.profile?.paused))
        setDeclinedCount(res.declinedCount ?? (action === 'stop' ? 0 : undefined))
      } catch (e) {
        setError(lifecycleErrorKey((e as { code?: string }).code))
      } finally {
        setBusy(false)
      }
    },
    [alias],
  )

  const block = useCallback(
    async (action: 'block' | 'unblock', learner: string) => {
      setBusy(true)
      setError(null)
      try {
        const res = await apiSend<{ blocked?: string[] }>('/api/social/tutors', 'POST', {
          action,
          alias,
          learner,
        })
        setBlocked(res.blocked ?? [])
        setHandle('')
      } catch (e) {
        setError(lifecycleErrorKey((e as { code?: string }).code))
      } finally {
        setBusy(false)
      }
    },
    [alias],
  )

  return (
    <TutorLifecycle
      locale={locale ?? stored ?? 'en'}
      paused={paused}
      declinedCount={declinedCount}
      busy={busy}
      error={error}
      loadError={loadError}
      onRetryLoad={load}
      blocked={blocked}
      handle={handle}
      onHandle={setHandle}
      onBlock={() => void block('block', handle)}
      onUnblock={(learner) => void block('unblock', learner)}
      onStop={() => void act('stop')}
      onResume={() => void act('resume')}
    />
  )
}

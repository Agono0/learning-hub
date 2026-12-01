'use client'

/**
 * A tutor stopping and returning (spec SOC-1106). Stopping is one action with one line of what it
 * does: the windows clear and the requests waiting on the tutor are declined with a stated reason,
 * while every session already held stays as it is. Returning needs a window set again, so the panel
 * says that instead of restoring the old ones silently. Logical CSS and dir mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

export const LIFECYCLE_KEYS = [
  'l9.lifecycle.title',
  'l9.lifecycle.intro',
  'l9.lifecycle.stop',
  'l9.lifecycle.resume',
  'l9.lifecycle.resumeHint',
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
  onStop,
  onResume,
}: {
  locale: string
  paused: boolean
  declinedCount?: number
  busy: boolean
  error: string | null
  onStop: () => void
  onResume: () => void
}) {
  const t = createTranslator(locale)
  return (
    <Panel className="space-y-2 rounded-3xl" dir={t.dir} data-testid="tutor-lifecycle">
      <h2 className="text-base font-semibold">{t.t('l9.lifecycle.title')}</h2>
      <p className="text-xs text-faint">{t.t('l9.lifecycle.intro')}</p>
      {paused ? (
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

  useEffect(() => {
    apiGet<{ profile: ProfileShape | null }>('/api/social/tutors')
      .then((r) => setPaused(Boolean(r.profile?.paused)))
      .catch(() => setPaused(false))
  }, [])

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

  return (
    <TutorLifecycle
      locale={locale ?? stored ?? 'en'}
      paused={paused}
      declinedCount={declinedCount}
      busy={busy}
      error={error}
      onStop={() => void act('stop')}
      onResume={() => void act('resume')}
    />
  )
}

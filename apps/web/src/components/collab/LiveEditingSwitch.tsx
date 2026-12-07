'use client'
import React, { useState } from 'react'
import type { Translate } from './PresenceStack'
import { useLiveFlag } from './useLiveFlag'
import { MotionSurface } from '@/motion'
import './collab-lane-catalogs'

/** The workspace's live editing switch, and the way back: turning it off stops live sync on the spot. */
export function LiveEditingSwitch({
  workspaceId,
  canChange,
  t,
}: {
  workspaceId: string
  canChange: boolean
  t: Translate
}) {
  const { live, loaded, set } = useLiveFlag(workspaceId)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <MotionSurface id="collab.live-switch" as="div" className="contents">
      <section
        data-testid="live-editing-switch"
        aria-label={t('collab.live.title')}
        className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
      >
        <label className="flex items-start gap-3 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            className="mt-1"
            checked={live}
            disabled={!loaded || busy || !canChange}
            onChange={(event) => {
              const next = event.currentTarget.checked
              setBusy(true)
              setError(null)
              set(next)
                .catch(() => setError(t('collab.live.failed')))
                .finally(() => setBusy(false))
            }}
          />
          <span>
            <span className="block text-sm font-medium text-neutral-800 dark:text-neutral-200">
              {t('collab.live.title')}
            </span>
            <span className="block text-xs text-neutral-600 dark:text-neutral-300">
              {canChange ? t('collab.live.hint') : t('collab.live.no-permission')}
            </span>
          </span>
        </label>
        {error ? (
          <p role="alert" className="mt-2 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}
      </section>
    </MotionSurface>
  )
}

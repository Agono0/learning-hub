'use client'

/**
 * Settings > Developer > Link index (spec 05 KNW-249, KNW-250).
 *
 * The diagnostics panel existed but nothing mounted it, so its numbers were
 * unreachable. This section gives it a home and the workspace it reads: the
 * workspace /p last used, else the first one, the same rule the quick switcher
 * follows. A person with no workspace yet sees that instead of an empty table.
 */
import React, { useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import { readDeviceStorage } from '@/lib/device-storage'
import { useStoredSetting } from '@/lib/settings-store'
import { LinkIndexPanel } from './LinkIndexPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

const WORKSPACE_KEY = 'pages-active-workspace'

/** The workspace /p last used, else the first one. */
async function activeWorkspaceId(): Promise<string | null> {
  const stored = typeof window === 'undefined' ? null : readDeviceStorage(WORKSPACE_KEY)
  if (stored) return stored
  const body = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
  return body.workspaces[0]?.id ?? null
}

export function LinkIndexDiagnosticsSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [resolved, setResolved] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    activeWorkspaceId()
      .then((id) => {
        if (live) setWorkspaceId(id)
      })
      .catch(() => {
        // A failed lookup is not "no workspace": say the read failed, not that the user must open a page.
        if (live) setFailed(true)
      })
      .finally(() => {
        if (live) setResolved(true)
      })
    return () => {
      live = false
    }
  }, [])

  if (!resolved) {
    return (
      <p aria-live="polite" className="text-sm text-neutral-500 dark:text-neutral-400">
        {t('diagnostics.loading')}
      </p>
    )
  }

  if (failed) {
    return (
      <section className="rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50">
        <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          {t('diagnostics.title')}
        </h2>
        <p
          data-testid="link-index-failed"
          role="alert"
          className="mt-2 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {t('diagnostics.error')}
        </p>
      </section>
    )
  }

  if (workspaceId === null) {
    return (
      <section className="rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50">
        <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          {t('diagnostics.title')}
        </h2>
        <p
          data-testid="link-index-no-workspace"
          className="mt-2 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {t('diagnostics.no-workspace')}
        </p>
      </section>
    )
  }

  return <LinkIndexPanel workspaceId={workspaceId} t={t} />
}

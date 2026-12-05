'use client'

/**
 * Settings > Developer > Link index (spec 05 KNW-249, KNW-250).
 *
 * The diagnostics panel existed but nothing mounted it, so its numbers were
 * unreachable. This section gives it a home and the workspace it reads: the
 * workspace /p last used, else the first one, the same rule the quick switcher
 * follows. A person with no workspace yet sees that instead of an empty table.
 *
 * Four states, not three (#2897): a read that failed is not an account without a
 * workspace. Both used to collapse into `null` and paint "open a page first",
 * which is false for a failure - the person may have pages open already, and the
 * instruction changes nothing - and left no way to ask again. The failure gets
 * its own sentence and a retry; `null` now means only what it says.
 */
import React, { useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import { useStoredSetting } from '@/lib/settings-store'
import { LinkIndexPanel } from './LinkIndexPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

const WORKSPACE_KEY = 'pages-active-workspace'

/**
 * The workspace /p last used, else the first one. `null` means the account has
 * none; a read that throws is the caller's to tell apart from that.
 */
async function activeWorkspaceId(): Promise<string | null> {
  const stored = typeof window === 'undefined' ? null : window.localStorage.getItem(WORKSPACE_KEY)
  if (stored) return stored
  const body = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
  return body.workspaces[0]?.id ?? null
}

type WorkspaceRead =
  | { status: 'loading' }
  | { status: 'ready'; workspaceId: string }
  | { status: 'none' }
  | { status: 'failed' }

/** The frame the two empty-ish states share, so they read as one panel. */
function SectionFrame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50">
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">{title}</h2>
      {children}
    </section>
  )
}

export function LinkIndexDiagnosticsSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [read, setRead] = useState<WorkspaceRead>({ status: 'loading' })
  /** The retry bumps this, and the effect below reads the workspace again. */
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    setRead({ status: 'loading' })
    activeWorkspaceId()
      .then((workspaceId) => {
        if (!live) return
        setRead(workspaceId === null ? { status: 'none' } : { status: 'ready', workspaceId })
      })
      .catch(() => {
        if (live) setRead({ status: 'failed' })
      })
    return () => {
      live = false
    }
  }, [attempt])

  if (read.status === 'loading') {
    return (
      <p aria-live="polite" className="text-sm text-neutral-500 dark:text-neutral-400">
        {t('diagnostics.loading')}
      </p>
    )
  }

  if (read.status === 'failed') {
    return (
      <SectionFrame title={t('diagnostics.title')}>
        <p
          role="alert"
          data-testid="link-index-load-failed"
          className="mt-2 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {t('diagnostics.load-failed')}
        </p>
        <button
          type="button"
          data-testid="link-index-retry"
          className="btn mt-3"
          onClick={() => setAttempt((n) => n + 1)}
        >
          {t('diagnostics.retry')}
        </button>
      </SectionFrame>
    )
  }

  if (read.status === 'none') {
    return (
      <SectionFrame title={t('diagnostics.title')}>
        <p
          data-testid="link-index-no-workspace"
          className="mt-2 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {t('diagnostics.no-workspace')}
        </p>
      </SectionFrame>
    )
  }

  return <LinkIndexPanel workspaceId={read.workspaceId} t={t} />
}

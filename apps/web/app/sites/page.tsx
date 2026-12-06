'use client'

/**
 * /sites: publish a page tree as a public site (spec 14.4). A site belongs to the workspace the
 * reader is in, which this page resolves the way the databases screen does rather than assuming a
 * workspace id.
 *
 * The lookup has four answers and the page tells them apart: still running, failed (with a way to
 * retry), no workspace, and a workspace id. Before this, one box said "No sites yet" for all of
 * them, so a failed /api/workspaces read as an empty account with no action and no way back
 * (#2270). Any answer that is not a list marks the page data-empty-page, and the shell's
 * background scatter stays out of the way (globals.css): with nothing to decorate the shapes were
 * the only thing on screen, and the topmost sat clipped behind the sticky header.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Globe } from 'lucide-react'
import { Button, Callout, PageHeader } from '@/ui'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { SitesWorkspace } from '@/components/sites/SitesWorkspace'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './sites-lane-catalogs'

/** What the workspace lookup settled on: still running, failed, no workspace, or an id. */
type WorkspaceLookup =
  { kind: 'loading' } | { kind: 'failed' } | { kind: 'none' } | { kind: 'ready'; id: string }

export default function SitesPage() {
  const { t, dir } = useAppTranslator()
  const [lookup, setLookup] = useState<WorkspaceLookup>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // The retry control bumps this counter: a retry is a new run of this read and nothing else
    // changes, so the counter is read here rather than listed as a dependency the effect never uses.
    void attempt
    let alive = true
    setLookup({ kind: 'loading' })
    loadActiveWorkspaceId().then(
      (id) => {
        if (!alive) return
        // An empty id is not a failure: it is an account with no workspace the reader can see.
        setLookup(id === '' ? { kind: 'none' } : { kind: 'ready', id })
      },
      () => {
        if (alive) setLookup({ kind: 'failed' })
      },
    )
    return () => {
      alive = false
    }
  }, [attempt])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])

  return (
    <MotionSurface id="sites.page" as="div" className="space-y-5 pb-8">
      <div
        dir={dir}
        className="space-y-5"
        data-empty-page={lookup.kind === 'ready' ? undefined : ''}
      >
        <PageHeader
          title={t('l7.sites.page.title')}
          subtitle={t('l7.sites.page.subtitle')}
          icon={<Globe className="h-5 w-5" />}
        />
        {lookup.kind === 'ready' ? (
          <SitesWorkspace t={t} workspaceId={lookup.id} />
        ) : lookup.kind === 'loading' ? (
          <p role="status" className="text-sm text-tertiary">
            {t('l7.common.loading')}
          </p>
        ) : (
          <Callout tone={lookup.kind === 'failed' ? 'danger' : 'warning'}>
            <p>{t(lookup.kind === 'failed' ? 'l7.sites.load.failed' : 'l7.sites.no.workspace')}</p>
            {lookup.kind === 'failed' && (
              <div className="mt-2">
                <Button onClick={retry}>{t('l7.sites.retry')}</Button>
              </div>
            )}
          </Callout>
        )}
      </div>
    </MotionSurface>
  )
}

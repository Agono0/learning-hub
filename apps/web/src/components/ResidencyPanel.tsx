'use client'

/**
 * Data residency (spec 11.18, PRM-220). A read-only row in workspace settings: the one region this
 * workspace's content lives in, the three regions with their status, the sentence that the choice is
 * fixed for the life of the workspace, and the plain statement that no move path exists rather than
 * a hidden option.
 *
 * The rules live in `@learning-hub/core/regions`; the API answers with the region and the list.
 */
import { useCallback, useEffect, useState } from 'react'
import { Globe2, Lock } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { WorkspaceRegionDialog } from '@/components/WorkspaceRegionDialog'
import { RESIDENCY_COVERED_IDS, RESIDENCY_EXCEPTIONS } from '@learning-hub/core/admin/residency'
import { apiGet } from '@/lib/transport'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'
import '@/ui/lane-catalogs/subsets/src-components--s4-s50'

interface RegionRow {
  code: string
  labelKey: string
  status: 'available' | 'unavailable'
}

interface RegionBody {
  region: string
  labelKey: string
  assigned: boolean
  regions: RegionRow[]
  choosable: { code: string; status: string; allowed: boolean }[]
  pickerVisible: boolean
  movePath: boolean
}

export function ResidencyPanel({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [body, setBody] = useState<RegionBody | null>(null)
  const [failed, setFailed] = useState(false)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  // Whether the workspace read has answered at all. Without it, "no workspace yet" and "still
  // loading" look the same, and the page showed a skeleton that could never resolve.
  const [workspacesRead, setWorkspacesRead] = useState(false)
  const [creating, setCreating] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [lookupKey, setLookupKey] = useState(0)

  // The workspace the person is in: the remembered one when the account can still see it, else the
  // first visible one (`lib/active-workspace.ts`). Taking `workspaces[0]` described the wrong
  // workspace for an account with more than one (#2664 item 2). `''` means the account has none;
  // a thrown read is `failed`, a different state.
  useEffect(() => {
    // `lookupKey` is the trigger, not a value this effect reads: a retry bumps the counter and the
    // read runs again. Naming it in the body is how the dependency says so out loud (check:hooks).
    void lookupKey
    let alive = true
    loadActiveWorkspaceId()
      .then((id) => {
        if (!alive) return
        setWorkspaceId(id || null)
        setWorkspacesRead(true)
      })
      .catch(() => {
        if (!alive) return
        setFailed(true)
        setWorkspacesRead(true)
      })
    return () => {
      alive = false
    }
  }, [lookupKey])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void reloadKey
    if (!workspaceId) return
    let alive = true
    apiGet<RegionBody>(`/api/workspace/region?workspaceId=${encodeURIComponent(workspaceId)}`)
      .then((next) => {
        if (alive) setBody(next)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [workspaceId, reloadKey])

  // A new attempt starts from a clean slate: the old error and the old body must not outlive it.
  const retry = useCallback(() => {
    setFailed(false)
    setBody(null)
    setWorkspacesRead(false)
    setLookupKey((k) => k + 1)
    setReloadKey((k) => k + 1)
  }, [])

  const onCreated = useCallback((workspace: { id: string }) => {
    setCreating(false)
    setFailed(false)
    setBody(null)
    setWorkspaceId(workspace.id)
    setReloadKey((k) => k + 1)
  }, [])

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title={t('residency.title')}
        subtitle={t('residency.subtitle')}
        icon={<Globe2 className="h-5 w-5" />}
        actions={<Button onClick={() => setCreating(true)}>{t('residency.create.open')}</Button>}
      />

      {creating ? (
        <WorkspaceRegionDialog
          locale={locale}
          onCreated={onCreated}
          onClose={() => setCreating(false)}
        />
      ) : null}

      {failed ? (
        <EmptyState title={t('residency.error.title')}>
          <p>{t('residency.error.body')}</p>
          <Button variant="secondary" onClick={retry}>
            {t('s4.failure.retry')}
          </Button>
        </EmptyState>
      ) : workspacesRead && !workspaceId ? (
        // The region request never runs without a workspace, so this page used to sit on the
        // skeleton for as long as it was open. An empty answer is an answer.
        <EmptyState title={t('residency.noWorkspace.title')}>
          {t('residency.noWorkspace.body')}
        </EmptyState>
      ) : !body ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : (
        <>
          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <p className="text-xs uppercase tracking-wide text-faint">{t('residency.row.label')}</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-medium text-neutral-900 dark:text-neutral-100">
              <Lock className="h-4 w-4 text-tertiary" aria-hidden />
              {t(body.labelKey)}
              <span className="font-mono text-sm text-faint">({body.region})</span>
            </p>
            <p className="mt-1 text-sm text-tertiary">
              {t(`residency.jurisdiction.${body.region}`)}
            </p>
            <p className="mt-2 text-sm text-tertiary">
              {body.assigned ? t('residency.row.assigned') : t('residency.row.chosen')}
            </p>
          </section>

          {/* DRS-002: what the pin covers, and what leaves the region with the reason, from the
              module that owns the lists rather than a second copy in this file. */}
          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t('residency.covered.title')}
            </h2>
            <ul className="mt-2 list-disc ps-5 text-sm text-secondary">
              {RESIDENCY_COVERED_IDS.map((id) => (
                <li key={id}>{t(`residency.covered.${id}`)}</li>
              ))}
            </ul>
            <h2 className="mt-4 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t('residency.exceptions.title')}
            </h2>
            <ul className="mt-2 space-y-1 text-sm text-secondary">
              {RESIDENCY_EXCEPTIONS.map((entry) => (
                <li key={entry.id}>
                  <span className="font-medium">{t(`residency.exception.${entry.id}.what`)}</span>
                  {' - '}
                  <span className="text-tertiary">{t(`residency.exception.${entry.id}.why`)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t('residency.list.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.regions.map((r) => {
                const allowed = body.choosable.find((c) => c.code === r.code)?.allowed ?? false
                return (
                  <li
                    key={r.code}
                    className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-sm text-secondary"
                  >
                    <span>
                      {t(r.labelKey)} <span className="font-mono text-faint">({r.code})</span>
                    </span>
                    <span className="flex items-center gap-2">
                      {r.code === body.region ? (
                        <Badge tone="success">{t('residency.list.current')}</Badge>
                      ) : null}
                      <Badge tone={r.status === 'available' && allowed ? 'neutral' : 'warning'}>
                        {r.status === 'available' && allowed
                          ? t('residency.status.available')
                          : t('residency.status.unavailable')}
                      </Badge>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>

          <Callout tone="neutral" title={t('residency.fixed.title')}>
            {t('residency.fixed.body')}
          </Callout>
          <Callout tone="warning" title={t('residency.move.title')}>
            {t('residency.move.body')}
          </Callout>
        </>
      )}
    </div>
  )
}

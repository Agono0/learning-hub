'use client'

/**
 * AccessGrantList / AccessGrantPanel: the workspace owner's view of every page grant, with revoke.
 *
 * The list is pure (rows in, markup out; revoke is a callback) so the render test can put both
 * locales through `react-dom/server`. Words carry the state, never colour alone: a grant says
 * "ends <date>", "no end" or "ended", a deny says so, and a tree grant says it covers sub-pages.
 * Revoking asks once on the row itself, then calls the page's own grant route.
 */
import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reportWriteFailure } from '@/lib/write-failure'
import { Badge, Button, Callout, EmptyState, Panel, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_s6ad_library_copy } from '@learning-hub/core/i18n/catalogs/lanes/s6ad-library-copy'

/**
 * The lanes this page paints, registered in the page's own module graph: the prerender renders the
 * client graph, and a lane the server registered alone never reaches it, so without this the served
 * HTML carries the keys as text. `registerLaneCatalogs` marks each lane loaded, so a later
 * `ensureLanes` for the same lane resolves without fetching a chunk this graph already carries.
 */
registerLaneCatalogs({
  's6ad-library-copy': en_s6ad_library_copy,
})

/** An end date the reader can read: an ISO slice shows Latin digits to an Arabic reader. */
function formatEndDate(ms: number, locale?: string | null): string {
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }).format(
      new Date(ms),
    )
  } catch {
    return new Date(ms).toISOString().slice(0, 10)
  }
}

export interface GrantRowView {
  pageId: string
  pageTitle: string
  principalId: string
  /** 'user' or 'group': a group must not read as a person. */
  principalKind?: 'user' | 'group'
  /** The member's name when the server could resolve it; null means the id is all there is. */
  principalName?: string | null
  level: 'full' | 'edit' | 'comment' | 'view'
  scope: 'page' | 'tree'
  effect: 'allow' | 'deny'
  expiresAt: number | null
  state: 'permanent' | 'active' | 'expired'
}

export function AccessGrantList({
  grants,
  locale,
  confirming = null,
  busyKey = null,
  onAskRevoke,
  onRevoke,
  onCancel,
}: {
  grants: GrantRowView[]
  locale?: string | null
  confirming?: string | null
  busyKey?: string | null
  onAskRevoke?: (key: string) => void
  onRevoke?: (grant: GrantRowView) => void
  onCancel?: () => void
}) {
  const { t, dir } = useAppTranslator(locale ?? 'en')
  if (grants.length === 0) {
    return (
      <div dir={dir}>
        <EmptyState title={t('grantPanel.empty')} description={t('grantPanel.emptyBody')} />
      </div>
    )
  }
  return (
    <ul dir={dir} className="space-y-2" data-testid="grant-list">
      {grants.map((g) => {
        const key = `${g.pageId}::${g.principalId}`
        return (
          <li
            key={key}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-subtle p-3"
            data-testid="grant-row"
            data-state={g.state}
          >
            <div className="min-w-0 space-y-0.5 text-sm">
              <p dir="auto" className="truncate font-medium">
                {g.pageTitle || t('grantPanel.untitled')}
              </p>
              <p dir="auto" className="text-secondary">
                {g.principalName ?? g.principalId}
              </p>
              <p className="flex flex-wrap gap-1">
                <Badge tone="neutral">{t(`grantPanel.level.${g.level}`)}</Badge>
                {g.principalKind === 'group' ? (
                  <Badge tone="neutral">{t('grantPanel.group')}</Badge>
                ) : null}
                {g.effect === 'deny' ? <Badge tone="neutral">{t('grantPanel.deny')}</Badge> : null}
                {g.scope === 'tree' ? <Badge tone="neutral">{t('grantPanel.tree')}</Badge> : null}
                <Badge tone="neutral">
                  {g.state === 'permanent'
                    ? t('grantPanel.noEnd')
                    : g.state === 'expired'
                      ? t('grantPanel.ended')
                      : t('grantPanel.endsOn', {
                          date: formatEndDate(g.expiresAt ?? 0, locale),
                        })}
                </Badge>
              </p>
            </div>
            {onRevoke && onAskRevoke ? (
              confirming === key ? (
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={busyKey === key}
                    onClick={() => onRevoke(g)}
                    data-testid="grant-revoke-confirm"
                  >
                    {t('grantPanel.revokeConfirm')}
                  </Button>
                  <Button variant="ghost" onClick={onCancel}>
                    {t('grantPanel.cancel')}
                  </Button>
                </div>
              ) : (
                <Button variant="ghost" onClick={() => onAskRevoke(key)} data-testid="grant-revoke">
                  {t('grantPanel.revoke')}
                </Button>
              )
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

interface GrantsResponse {
  workspaceName: string
  grants: GrantRowView[]
  summary: { total: number; live: number; expired: number }
}

export function AccessGrantPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const queryClient = useQueryClient()
  // Three different answers, kept apart on purpose: still looking (undefined), looked and the
  // account has no workspace (null, a real state that renders its own empty state), and the lookup
  // itself failed (`lookupError`). A failed read must never take the null branch: it would tell an
  // owner they have no workspace, and nothing to revoke, when the list simply did not load.
  const [workspaceId, setWorkspaceId] = useState<string | null | undefined>(undefined)
  const [lookupError, setLookupError] = useState<unknown>(null)
  const [lookupFailed, setLookupFailed] = useState(false)
  const [lookupTry, setLookupTry] = useState(0)
  const [confirming, setConfirming] = useState<string | null>(null)

  // The workspace comes from the house resolver (`lib/active-workspace.ts`), the same one the sites
  // and automations screens use: the remembered workspace when the account can still see it, else
  // the first visible one. Reading `pages-active-workspace` alone dead-ended the panel, because
  // nothing in the app writes that key, so an owner with a workspace was told there is none
  // (#2444).
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void lookupTry
    let alive = true
    setLookupFailed(false)
    setWorkspaceId(undefined)
    void loadActiveWorkspaceId()
      .then((id) => {
        if (alive) setWorkspaceId(id || null)
      })
      .catch((error: unknown) => {
        if (!alive) return
        setLookupError(error)
        setLookupFailed(true)
      })
    return () => {
      alive = false
    }
  }, [lookupTry])

  const grants = useQuery<GrantsResponse>({
    queryKey: ['workspace-grants', workspaceId],
    queryFn: () =>
      apiGet<GrantsResponse>(
        `/api/access/workspace-grants?workspaceId=${encodeURIComponent(workspaceId!)}`,
      ),
    enabled: Boolean(workspaceId),
    retry: false,
  })

  const revoke = useMutation<unknown, Error, GrantRowView>({
    mutationFn: (g) =>
      apiSend(
        `/api/pages/${encodeURIComponent(g.pageId)}/grants?workspaceId=${encodeURIComponent(
          workspaceId!,
        )}&principalId=${encodeURIComponent(g.principalId)}`,
        'DELETE',
      ),
    onSuccess: async () => {
      setConfirming(null)
      await queryClient.invalidateQueries({ queryKey: ['workspace-grants', workspaceId] })
    },
    // A revoke that did not land leaves the grant in place while the row disappears optimistically,
    // so the panel would show access removed that is still there.
    onError: (err) => reportWriteFailure(err, 'that access revoke'),
  })

  return (
    <div dir={dir} className="mx-auto max-w-2xl space-y-4 p-4" data-testid="grant-panel">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">{t('grantPanel.title')}</h1>
        <p className="text-sm text-secondary">{t('grantPanel.subtitle')}</p>
      </header>
      {lookupFailed ? (
        <LocalizedLoadFailure
          error={lookupError}
          what={t('failure.what.workspaces')}
          onRetry={() => setLookupTry((n) => n + 1)}
        />
      ) : workspaceId === undefined || grants.isLoading ? (
        <Skeleton className="h-32" />
      ) : !workspaceId ? (
        <EmptyState
          title={t('grantPanel.noWorkspace')}
          description={t('grantPanel.noWorkspaceBody')}
        />
      ) : grants.isError || !grants.data ? (
        <div className="flex flex-wrap items-center gap-2" data-testid="grant-panel-failed">
          <Callout tone="warning">{t('grantPanel.failed')}</Callout>
          <Button
            variant="secondary"
            disabled={grants.isFetching}
            onClick={() => void grants.refetch()}
          >
            {t('grantPanel.retry')}
          </Button>
        </div>
      ) : (
        <Panel
          title={t('grantPanel.workspace', { name: grants.data.workspaceName })}
          description={t('grantPanel.summary', {
            live: grants.data.summary.live,
            expired: grants.data.summary.expired,
          })}
        >
          {revoke.isError ? <Callout tone="danger">{t('grantPanel.revokeFailed')}</Callout> : null}
          <AccessGrantList
            grants={grants.data.grants}
            locale={locale}
            confirming={confirming}
            busyKey={
              revoke.isPending && revoke.variables
                ? `${revoke.variables.pageId}::${revoke.variables.principalId}`
                : null
            }
            onAskRevoke={setConfirming}
            onRevoke={(g) => revoke.mutate(g)}
            onCancel={() => setConfirming(null)}
          />
        </Panel>
      )}
    </div>
  )
}

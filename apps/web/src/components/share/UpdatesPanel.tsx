'use client'

/**
 * Creator updates, from the subscriber's side.
 *
 * Checking fetches the manifest from the channel's host (read-only). Review
 * shows the per-version diff and the merge preview before anything is
 * applied. Apply runs the same learner-state-preserving merge the CLI, MCP
 * and server hosts use, and records one sync entry.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { useCallback, useEffect, useState } from 'react'
import { updateLogLine } from '@learning-hub/core/share-channels/update-note'
import { Badge, Button, Callout, Panel } from '@/ui'
import { shareAction } from './api'
import type {
  ChannelManifestView,
  SubscriptionRowView,
  SyncPlanStepView,
  SyncPlanView,
  SyncRecordView,
} from './types'

/**
 * One pending version's line in the subscriber's log (UPN-001.2): the publisher's own words when
 * they wrote any, the counts otherwise, and the local-edit note that follows either way. Exported
 * so the test can hold the wording still without mounting the panel.
 */
export function stepLogLine(step: SyncPlanStepView): string {
  const counts = {
    added: step.diff.addedIds.length,
    changed: step.diff.changedIds.length,
    removed: step.diff.removedIds.length,
  }
  return `v${step.version}: ${updateLogLine(step.note, counts)} (kept locally)`
}

export function UpdatesPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useMemo(() => createTranslator(locale), [locale])
  const [rows, setRows] = useState<SubscriptionRowView[] | null>(null)
  const [manifests, setManifests] = useState<Record<string, ChannelManifestView | null>>({})
  const [plans, setPlans] = useState<Record<string, SyncPlanView>>({})
  const [records, setRecords] = useState<Record<string, SyncRecordView[]>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await shareAction<{ ok: boolean; subscriptions: SubscriptionRowView[] }>({
        action: 'subscriptions',
      })
      setRows(res.subscriptions ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const hosted = (rows ?? []).filter((row) => row.hostBaseUrl)

  async function check(row: SubscriptionRowView) {
    setBusy(row.channelId)
    setError(null)
    try {
      const fetched = await shareAction<{ manifest: ChannelManifestView | null }>({
        action: 'fetch-manifest',
        hostBaseUrl: row.hostBaseUrl!,
        channelId: row.channelId,
      })
      const manifest = fetched.manifest
      setManifests((prev) => ({ ...prev, [row.channelId]: manifest }))
      if (manifest && manifest.currentVersion > row.localVersion) {
        const plan = await shareAction<SyncPlanView>({
          action: 'sync-plan',
          channelId: row.channelId,
          localVersion: row.localVersion,
          manifest,
        })
        setPlans((prev) => ({ ...prev, [row.channelId]: plan }))
      } else {
        setPlans((prev) => {
          const next = { ...prev }
          delete next[row.channelId]
          return next
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(null)
    }
  }

  async function checkAll() {
    for (const row of hosted) await check(row)
  }

  async function apply(row: SubscriptionRowView) {
    setBusy(row.channelId)
    setError(null)
    try {
      const res = await shareAction<{ ok: boolean; record: SyncRecordView }>({
        action: 'sync',
        channelId: row.channelId,
      })
      const record = res.record
      setNotice(
        record.outcome === 'updated'
          ? `Updated to version ${record.toVersion}: ${record.merge?.addedCount ?? 0} added, ${record.merge?.updatedCount ?? 0} updated, ${record.merge?.conflictCount ?? 0} kept yours.`
          : record.outcome === 'already-current'
            ? 'Already up to date.'
            : `Sync failed: ${record.errorMessage ?? record.errorCode ?? 'unknown error'}`,
      )
      await load()
      await loadRecords(row.channelId)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(null)
    }
  }

  async function loadRecords(channelId: string) {
    const res = await shareAction<{ ok: boolean; records: SyncRecordView[] }>({
      action: 'sync-records',
      channelId,
      limit: 5,
    })
    setRecords((prev) => ({ ...prev, [channelId]: res.records ?? [] }))
  }

  if (rows === null) return <p className="text-sm text-tertiary">Loading your channels…</p>
  if (hosted.length === 0) {
    return (
      <Panel title="Updates">
        <p className="text-sm text-secondary">
          Channels you join from a link show their updates here. Nothing to check yet.
        </p>
      </Panel>
    )
  }

  return (
    <Panel
      title="Updates"
      actions={
        <Button variant="secondary" onClick={() => void checkAll()}>
          Check all
        </Button>
      }
    >
      {notice && <Callout tone="success">{notice}</Callout>}
      {error && <Callout tone="warning">{error}</Callout>}
      <ul className="space-y-2">
        {hosted.map((row) => {
          const manifest = manifests[row.channelId]
          const plan = plans[row.channelId]
          const pending = manifest ? manifest.currentVersion > row.localVersion : row.hasPending
          return (
            <li
              key={row.channelId}
              className="space-y-2 rounded-[16px] border border-neutral-200 p-3 dark:border-(--hub-border)"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{row.title || row.channelId}</span>
                <span className="text-xs text-tertiary">you have v{row.localVersion}</span>
                {row.closedAt ? (
                  <Badge tone="warning">{t.t('l11b.close.mark')}</Badge>
                ) : pending ? (
                  <Badge tone="accent">
                    {manifest ? `${manifest.currentVersion - row.localVersion} new` : 'updates'}
                  </Badge>
                ) : (
                  <Badge tone="neutral">up to date</Badge>
                )}
                {!row.closedAt && (
                  <Button
                    variant="secondary"
                    disabled={busy === row.channelId}
                    onClick={() => void check(row)}
                  >
                    {busy === row.channelId ? 'Checking…' : 'Check'}
                  </Button>
                )}
                {!row.closedAt && pending && (
                  <Button disabled={busy === row.channelId} onClick={() => void apply(row)}>
                    Apply update
                  </Button>
                )}
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => void loadRecords(row.channelId)}
                >
                  Sync history
                </button>
              </div>
              {plan && plan.steps.length > 0 && (
                <ul className="space-y-1 text-xs text-secondary">
                  {plan.steps.map((step) => (
                    <li key={step.version}>
                      {stepLogLine(step)}
                      {step.changelog ? ` · ${step.changelog}` : ''}
                    </li>
                  ))}
                </ul>
              )}
              {plan && plan.conflictIds.length > 0 && (
                <Callout tone="neutral">
                  {plan.conflictIds.length} item{plan.conflictIds.length === 1 ? '' : 's'} you
                  edited also changed upstream. Yours stays; the channel copy is kept beside it.
                </Callout>
              )}
              {records[row.channelId] && records[row.channelId]!.length > 0 && (
                <ul className="space-y-1 text-xs text-tertiary">
                  {records[row.channelId]!.map((record) => (
                    <li key={`${record.at}-${record.toVersion}`}>
                      {record.at.slice(0, 16).replace('T', ' ')} · {record.outcome} · v
                      {record.fromVersion} to v{record.toVersion}
                      {record.errorMessage ? ` · ${record.errorMessage}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

'use client'

/**
 * Shared Materials: the studio that ties the guided flows together.
 *
 * Subscriptions live in the local SQLite store (the same tables the CLI, MCP
 * and headless server use), so sync history, pending flags and importing into
 * the library are real. A pre-SQLite localStorage roster is migrated once, and
 * only marked migrated after every subscription was written; the legacy data
 * itself is kept.
 */
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Badge, Button, Callout, Panel, Tabs } from '@/ui'
import {
  legacyMigrationDone,
  markLegacyMigrated,
  readLegacySubscriptions,
} from '@/lib/channel-subscriptions-storage'
import { shareAction } from './share/api'
import { AdvancedPanel } from './share/AdvancedPanel'
import { CollectionsPanel } from './share/CollectionsPanel'
import { HostingPanel } from './share/HostingPanel'
import { ShareWizard } from './share/ShareWizard'
import { UpdatesPanel } from './share/UpdatesPanel'
import type { SubscriptionRowView, SyncRecordView } from './share/types'

type PanelTab = 'mine' | 'share' | 'updates' | 'hosting' | 'collections' | 'advanced'

export function ShareChannelsPanel() {
  const [tab, setTab] = useState<PanelTab>('mine')
  const [rows, setRows] = useState<SubscriptionRowView[] | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [records, setRecords] = useState<Record<string, SyncRecordView[]>>({})
  const [confirmLeave, setConfirmLeave] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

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
    void (async () => {
      if (!legacyMigrationDone()) {
        const legacy = readLegacySubscriptions()
        if (legacy.length === 0) {
          markLegacyMigrated()
        } else {
          let moved = 0
          for (const sub of legacy) {
            try {
              await shareAction({
                action: 'subscribe',
                manifest: sub.manifest,
                ...(sub.hostBaseUrl ? { hostBaseUrl: sub.hostBaseUrl } : {}),
                ...(sub.inviteToken ? { inviteToken: sub.inviteToken } : {}),
              })
              moved += 1
            } catch (err) {
              const text = err instanceof Error ? err.message : String(err)
              if (text.toLowerCase().includes('already subscribed')) moved += 1
            }
          }
          if (moved === legacy.length) markLegacyMigrated()
          else
            setNotice(
              `Moved ${moved} of ${legacy.length} saved subscriptions into the library store. The rest are still in the old browser storage; join them again from their links.`,
            )
        }
      }
      await load()
    })()
  }, [load])

  async function syncNow(channelId: string) {
    setBusy(channelId)
    setError(null)
    setNotice(null)
    try {
      const res = await shareAction<{ ok: boolean; record: SyncRecordView }>({
        action: 'sync',
        channelId,
      })
      setNotice(
        res.record.outcome === 'updated'
          ? `Updated to version ${res.record.toVersion}.`
          : res.record.outcome === 'already-current'
            ? 'Already up to date.'
            : `Sync failed: ${res.record.errorMessage ?? res.record.errorCode ?? 'unknown error'}`,
      )
      await load()
      await loadRecords(channelId)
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

  async function importDeck(channelId: string) {
    setBusy(channelId)
    setError(null)
    try {
      const res = await shareAction<{ ok: boolean; deckName?: string; error?: string }>({
        action: 'import',
        channelId,
      })
      setNotice(
        res.ok
          ? `Added to your decks as "${res.deckName ?? channelId}".`
          : (res.error ?? 'The deck could not be created.'),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(null)
    }
  }

  async function leave(channelId: string) {
    setBusy(channelId)
    setError(null)
    try {
      await shareAction({ action: 'unsubscribe', channelId })
      setNotice('You left that channel. A deck you imported stays in your library.')
      setConfirmLeave(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-4">
      <Tabs<PanelTab>
        label="Shared materials"
        value={tab}
        onChange={setTab}
        items={[
          { key: 'mine', label: 'Shared with me' },
          { key: 'share', label: 'Share' },
          { key: 'updates', label: 'Updates' },
          { key: 'hosting', label: 'Hosting' },
          { key: 'collections', label: 'Collections' },
          { key: 'advanced', label: 'Advanced' },
        ]}
      />

      {notice && (
        <Callout tone="success">
          <p className="text-sm">{notice}</p>
        </Callout>
      )}
      {error && (
        <Callout tone="warning">
          <p className="text-sm">{error}</p>
        </Callout>
      )}

      {tab === 'mine' && (
        <Panel title="Channels you follow">
          {rows === null ? (
            <p className="text-sm text-tertiary">Loading your channels…</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-secondary">
              Nothing yet. Open a share link someone sent you, or publish a deck from the Share tab.
            </p>
          ) : (
            <ul className="space-y-2">
              {rows.map((row) => {
                const open = expanded === row.channelId
                return (
                  <li
                    key={row.channelId}
                    className="space-y-2 rounded-[16px] border border-neutral-200 p-3 dark:border-(--hub-border)"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className="text-start"
                        onClick={() => {
                          setExpanded(open ? null : row.channelId)
                          if (!open) void loadRecords(row.channelId)
                        }}
                      >
                        <span className="text-sm font-medium">{row.title || row.channelId}</span>
                        <span className="block text-xs text-tertiary">
                          by {row.authorHandle || 'unknown'} · you have v{row.localVersion}
                          {row.hasPending ? ' · update available' : ''}
                        </span>
                      </button>
                      {row.hasPending && <Badge tone="accent">update</Badge>}
                      <Badge tone="neutral">{row.visibility}</Badge>
                      <Link
                        className="text-xs underline"
                        href={`/shared/detail?channelId=${encodeURIComponent(row.channelId)}`}
                      >
                        Details
                      </Link>
                      <div className="flex flex-wrap gap-1">
                        {row.hostBaseUrl && (
                          <Button
                            variant="secondary"
                            disabled={busy === row.channelId}
                            onClick={() => void syncNow(row.channelId)}
                          >
                            Check now
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          disabled={busy === row.channelId}
                          onClick={() => void importDeck(row.channelId)}
                        >
                          Add to my decks
                        </Button>
                        {confirmLeave === row.channelId ? (
                          <Button
                            variant="danger"
                            disabled={busy === row.channelId}
                            onClick={() => void leave(row.channelId)}
                          >
                            Confirm leave
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            onClick={() => setConfirmLeave(row.channelId)}
                            title="Your imported deck stays in your library"
                          >
                            Leave
                          </Button>
                        )}
                      </div>
                    </div>
                    {open && (
                      <div className="space-y-1 border-t border-neutral-100 pt-2 text-xs text-tertiary dark:border-(--hub-border)">
                        {records[row.channelId] && records[row.channelId]!.length > 0 ? (
                          records[row.channelId]!.map((record) => (
                            <p key={`${record.at}-${record.toVersion}`}>
                              {record.at.slice(0, 16).replace('T', ' ')} · {record.outcome} · v
                              {record.fromVersion} to v{record.toVersion}
                              {record.merge
                                ? ` · ${record.merge.addedCount} added, ${record.merge.updatedCount} updated, ${record.merge.conflictCount} conflicts`
                                : ''}
                              {record.errorMessage ? ` · ${record.errorMessage}` : ''}
                            </p>
                          ))
                        ) : (
                          <p>No sync history yet.</p>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      )}

      {tab === 'share' && <ShareWizard onPublished={() => void load()} />}
      {tab === 'updates' && <UpdatesPanel />}
      {tab === 'hosting' && <HostingPanel />}
      {tab === 'collections' && <CollectionsPanel />}
      {tab === 'advanced' && <AdvancedPanel />}
    </div>
  )
}

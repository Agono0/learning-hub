'use client'

/**
 * A quiet strip above the studio: checks every hosted subscription when the
 * page opens, when the window regains focus, and every ten minutes while it
 * stays open. Checking only fetches manifests; nothing is merged until the
 * person presses Apply, and the merge never touches notes, progress or
 * scheduling.
 */
import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Callout, Panel } from '@/ui'
import { shareAction } from './share/api'
import type { ChannelManifestView, SubscriptionRowView } from './share/types'
import { writeFailureText } from '@/lib/write-failure'

const CHECK_INTERVAL_MS = 10 * 60 * 1000

export function ChannelUpdatesBanner() {
  const [rows, setRows] = useState<SubscriptionRowView[]>([])
  const [pending, setPending] = useState<Record<string, number>>({})
  const [checkedAt, setCheckedAt] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await shareAction<{ ok: boolean; subscriptions: SubscriptionRowView[] }>({
        action: 'subscriptions',
      })
      setRows((res.subscriptions ?? []).filter((row) => row.hostBaseUrl))
    } catch {
      /* the studio shows the real error */
    }
  }, [])

  const check = useCallback(async (targets: SubscriptionRowView[]) => {
    const found: Record<string, number> = {}
    for (const row of targets) {
      try {
        const res = await shareAction<{ manifest: ChannelManifestView | null }>({
          action: 'fetch-manifest',
          hostBaseUrl: row.hostBaseUrl!,
          channelId: row.channelId,
        })
        if (res.manifest && res.manifest.currentVersion > row.localVersion) {
          found[row.channelId] = res.manifest.currentVersion - row.localVersion
        }
      } catch {
        /* a host that is down is reported when the person checks it directly */
      }
    }
    setPending(found)
    setCheckedAt(new Date().toISOString())
  }, [])

  useEffect(() => {
    void (async () => {
      await load()
    })()
  }, [load])

  useEffect(() => {
    if (rows.length === 0) return
    void check(rows)
    const timer = window.setInterval(() => void check(rows), CHECK_INTERVAL_MS)
    const onFocus = () => void check(rows)
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [rows, check])

  async function applyAll() {
    setBusy(true)
    setNotice(null)
    try {
      const res = await shareAction<{
        ok: boolean
        summary: { checked: number; updated: number; alreadyCurrent: number; failed: number }
      }>({ action: 'sync-all' })
      setNotice(
        `Checked ${res.summary.checked}: ${res.summary.updated} updated, ${res.summary.alreadyCurrent} already current, ${res.summary.failed} failed.`,
      )
      setPending({})
      await load()
    } catch (err) {
      setNotice(writeFailureText(err, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  if (rows.length === 0) return null
  const waiting = Object.values(pending).reduce((sum, n) => sum + n, 0)

  return (
    <Panel as="div">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">Channel updates</span>
          {waiting > 0 ? (
            <Badge tone="accent">
              {waiting} update{waiting === 1 ? '' : 's'} on {Object.keys(pending).length} channel
              {Object.keys(pending).length === 1 ? '' : 's'}
            </Badge>
          ) : (
            <Badge tone="neutral">up to date</Badge>
          )}
          {checkedAt && (
            <span className="text-xs text-tertiary">checked {checkedAt.slice(11, 16)}</span>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void check(rows)}>
            Check now
          </Button>
          {waiting > 0 && (
            <Button disabled={busy} onClick={() => void applyAll()}>
              {busy ? 'Applying…' : 'Apply all updates'}
            </Button>
          )}
        </div>
      </div>
      {notice && <Callout tone="neutral">{notice}</Callout>}
    </Panel>
  )
}

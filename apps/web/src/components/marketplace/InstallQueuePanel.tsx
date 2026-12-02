'use client'

/**
 * Queued installs (MKT-901): the list of installs waiting for a connection, the flush when the
 * connection returns, and the result of the last flush until the reader dismisses it. It mounts on the
 * marketplace page so the flush runs whichever item page is open, or none.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Badge, Button, Callout, Panel } from '@/ui'
import type { InstallFlushResult, QueuedInstall } from '@learning-hub/core/marketplace'
import { cancelQueued } from '@learning-hub/core/marketplace'
import { apiGet, apiSend } from '@/lib/transport'
import { getDeviceIdentity } from '@/lib/device'
import {
  flushInstallQueue,
  loadCachedDetail,
  loadQueue,
  loadResults,
  saveQueue,
  saveResults,
} from '@/lib/marketplace-offline-store'
import { offlineCopy, type OfflineLang } from '@/lib/marketplace-offline-copy'

export const QUEUE_CHANGED_EVENT = 'lh:marketplace-queue'
export const QUEUE_FLUSHED_EVENT = 'lh:marketplace-flushed'

function nameOf(themeId: string): string {
  const saved = loadCachedDetail(themeId)?.response as { listing?: { name?: string } } | undefined
  return saved?.listing?.name ?? themeId
}

export function InstallQueueView({
  lang,
  queue,
  results,
  onCancel,
  onDismiss,
  names,
}: {
  lang: OfflineLang
  queue: readonly QueuedInstall[]
  results: readonly InstallFlushResult[]
  onCancel: (item: QueuedInstall) => void
  onDismiss: () => void
  names: Record<string, string>
}) {
  const copy = offlineCopy(lang)
  if (queue.length === 0 && results.length === 0) return null
  const done = results.filter((r) => r.ok).length
  const failed = results.filter((r) => !r.ok)
  return (
    <Panel title={copy.text('resultsTitle')}>
      <div data-testid="install-queue" className="space-y-3">
        {queue.length > 0 && (
          <ul className="space-y-2">
            {queue.map((item) => (
              <li
                key={`${item.themeId}@${item.version}`}
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <bdi className="min-w-0 break-words font-medium">
                  {names[item.themeId] ?? item.themeId}
                </bdi>
                <span className="flex flex-wrap items-center gap-2">
                  <Badge tone="warning">{copy.text('pending')}</Badge>
                  <Button variant="ghost" onClick={() => onCancel(item)}>
                    {copy.text('cancel')}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {results.length > 0 && (
          <Callout tone={failed.length > 0 ? 'warning' : 'success'}>
            <p>{copy.text('flushed', { done, failed: failed.length })}</p>
            {failed.length > 0 && (
              <ul className="mt-1 list-disc ps-5">
                {failed.map((r) => (
                  <li key={`${r.themeId}@${r.version}`}>
                    {/* The name keeps its own direction (a Latin name inside Arabic text would
                        otherwise pull the closing full stop to the wrong side). */}
                    <bdi className="font-medium">{names[r.themeId] ?? r.themeId}</bdi>
                    {': '}
                    {r.reason ? copy.reason(r.reason) : ''}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2">
              <Button variant="ghost" onClick={onDismiss}>
                {copy.text('dismiss')}
              </Button>
            </div>
          </Callout>
        )}
      </div>
    </Panel>
  )
}

export function InstallQueuePanel({ lang }: { lang: OfflineLang }) {
  const [queue, setQueue] = useState<QueuedInstall[]>([])
  const [results, setResults] = useState<InstallFlushResult[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const running = useRef(false)

  const refresh = useCallback(() => {
    const device = getDeviceIdentity().deviceId
    const q = loadQueue(device)
    const r = loadResults()
    setQueue(q)
    setResults(r)
    setNames(Object.fromEntries([...q, ...r].map((x) => [x.themeId, nameOf(x.themeId)])))
  }, [])

  const flush = useCallback(async () => {
    if (running.current) return
    const device = getDeviceIdentity().deviceId
    if (loadQueue(device).length === 0) return
    running.current = true
    try {
      const out = await flushInstallQueue({
        deviceId: device,
        getDetail: (id) =>
          apiGet<Record<string, unknown>>(`/api/marketplace?id=${encodeURIComponent(id)}`),
        install: (id) => apiSend('/api/marketplace', 'POST', { action: 'install', id }),
        onProgress: refresh,
      })
      refresh()
      if (out.results.length > 0) window.dispatchEvent(new Event(QUEUE_FLUSHED_EVENT))
    } finally {
      running.current = false
    }
  }, [refresh])

  useEffect(() => {
    refresh()
    if (typeof navigator === 'undefined' || navigator.onLine) void flush()
    const onOnline = () => void flush()
    const onChanged = () => {
      refresh()
      if (navigator.onLine) void flush()
    }
    window.addEventListener('online', onOnline)
    window.addEventListener(QUEUE_CHANGED_EVENT, onChanged)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener(QUEUE_CHANGED_EVENT, onChanged)
    }
  }, [flush, refresh])

  return (
    <InstallQueueView
      lang={lang}
      queue={queue}
      results={results}
      names={names}
      onCancel={(item) => {
        const device = getDeviceIdentity().deviceId
        saveQueue(cancelQueued(loadQueue(device), item.themeId, item.version), device)
        refresh()
        window.dispatchEvent(new Event(QUEUE_CHANGED_EVENT))
      }}
      onDismiss={() => {
        saveResults([])
        refresh()
      }}
    />
  )
}

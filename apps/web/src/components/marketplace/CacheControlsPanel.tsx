'use client'

/**
 * Offline storage (MKT-906): how much the marketplace keeps on this device, and clear actions that say what
 * is lost. Installed themes and the reader's own pages are never counted or touched. Only what exists is
 * listed: saved pages (item pages and the saved catalog) and queued installs. There is no package or
 * thumbnail cache yet, so those two spec categories are not shown instead of showing a fake 0.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Button, Callout, Panel, useToast } from '@/ui'
import { getDeviceIdentity } from '@/lib/device'
import { catalogCacheBytes, clearCatalogCache } from '@/lib/marketplace-client'
import {
  cacheSizes,
  clearQueuedInstalls,
  clearSavedDetails,
  formatCacheBytes,
  formatCacheNumber,
  type CacheSizes,
} from '@/lib/marketplace-offline-store'
import { offlineCopy, type OfflineLang } from '@/lib/marketplace-offline-copy'
import { QUEUE_CHANGED_EVENT } from './InstallQueuePanel'

type Target = 'saved' | 'queued' | 'all'

export function CacheControlsView({
  lang,
  sizes,
  confirming,
  onClear,
  onConfirm,
  onBack,
}: {
  lang: OfflineLang
  sizes: CacheSizes
  confirming: Target | null
  onClear: (target: Target) => void
  onConfirm: () => void
  onBack: () => void
}) {
  const copy = offlineCopy(lang)
  const empty = sizes.savedPages === 0 && sizes.queuedInstalls === 0
  const needsCount = confirming === 'queued' || confirming === 'all'
  const rows: { target: Target; label: string; value: string; note: string; disabled: boolean }[] =
    [
      {
        target: 'saved',
        label: copy.text('storageSavedPages'),
        value: formatCacheBytes(sizes.savedPages, lang),
        note: copy.text('storageSavedPagesNote'),
        disabled: sizes.savedPages === 0,
      },
      {
        target: 'queued',
        label: copy.text('storageQueued'),
        value: formatCacheNumber(sizes.queuedInstalls, lang),
        note: copy.text('storageQueuedNote'),
        disabled: sizes.queuedInstalls === 0,
      },
    ]
  return (
    <Panel title={copy.text('storageTitle')}>
      <div data-testid="cache-controls" className="space-y-3">
        {empty && <p className="text-sm text-secondary">{copy.text('storageEmpty')}</p>}
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.target} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">{row.label}</span>
                <span className="flex items-center gap-2">
                  <bdi className="text-sm tabular-nums">{row.value}</bdi>
                  <Button
                    variant="ghost"
                    disabled={row.disabled}
                    onClick={() => onClear(row.target)}
                  >
                    {copy.text('storageClear')}
                  </Button>
                </span>
              </div>
              <p className="text-xs text-secondary">{row.note}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 flex-1 text-xs text-secondary">{copy.text('storageAllNote')}</p>
          <Button variant="secondary" disabled={empty} onClick={() => onClear('all')}>
            {copy.text('storageClearAll')}
          </Button>
        </div>
        {confirming && needsCount && (
          <Callout tone="warning">
            <p>
              {sizes.queuedInstalls === 1
                ? copy.text('storageConfirmQueuedOne')
                : copy.text('storageConfirmQueued', {
                    n: formatCacheNumber(sizes.queuedInstalls, lang),
                  })}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="danger" onClick={onConfirm}>
                {copy.text('storageConfirm')}
              </Button>
              <Button variant="ghost" onClick={onBack}>
                {copy.text('storageBack')}
              </Button>
            </div>
          </Callout>
        )}
        <p className="text-xs text-secondary">{copy.text('storageInstalledSafe')}</p>
      </div>
    </Panel>
  )
}

export function CacheControlsPanel({ lang }: { lang: OfflineLang }) {
  const { toast } = useToast()
  const [sizes, setSizes] = useState<CacheSizes>({ savedPages: 0, queuedInstalls: 0 })
  const [confirming, setConfirming] = useState<Target | null>(null)
  const copy = offlineCopy(lang)

  const refresh = useCallback(() => {
    setSizes(cacheSizes(getDeviceIdentity().deviceId, catalogCacheBytes()))
  }, [])

  useEffect(() => {
    refresh()
    window.addEventListener(QUEUE_CHANGED_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(QUEUE_CHANGED_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [refresh])

  function run(target: Target) {
    const device = getDeviceIdentity().deviceId
    if (target === 'saved' || target === 'all') {
      clearSavedDetails()
      clearCatalogCache()
    }
    if (target === 'queued' || target === 'all') {
      clearQueuedInstalls(device)
      window.dispatchEvent(new Event(QUEUE_CHANGED_EVENT))
    }
    setConfirming(null)
    refresh() // the numbers update at once, no reload (rule 6)
    toast({ tone: 'success', title: copy.text('storageCleared') })
  }

  function ask(target: Target) {
    // Anything that cancels queued installs shows the count first (rule 4).
    const cancelsQueue = (target === 'queued' || target === 'all') && sizes.queuedInstalls > 0
    if (cancelsQueue) setConfirming(target)
    else run(target)
  }

  return (
    <CacheControlsView
      lang={lang}
      sizes={sizes}
      confirming={confirming}
      onClear={ask}
      onConfirm={() => confirming && run(confirming)}
      onBack={() => setConfirming(null)}
    />
  )
}

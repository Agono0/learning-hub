'use client'

/**
 * WorldLedgerExport — download the signed study-coin ledger as JSON, and the
 * link to the paged coin history. Goes through apiDownload so native shells
 * get the save dialog (same pattern as ArenaExportButtons).
 */
import React, { useState } from 'react'
import Link from 'next/link'
import { Coins, Download } from 'lucide-react'
import { Button, useToast } from '@/ui'
import { apiDownload } from '@/lib/transport'

export const LEDGER_EXPORT_PATH = '/api/world/ledger'

export function ledgerExportFileName(now: Date = new Date()): string {
  return `study-coin-ledger-${now.toISOString().slice(0, 10)}.json`
}

export function WorldLedgerExport(): React.ReactElement {
  const [busy, setBusy] = useState(false)
  const { toast } = useToast()

  async function run(): Promise<void> {
    setBusy(true)
    try {
      await apiDownload(LEDGER_EXPORT_PATH, ledgerExportFileName())
    } catch {
      toast({
        tone: 'danger',
        title: 'Export failed',
        description: 'Try again in a moment.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-white/60 px-3 py-2.5 dark:border-(--hub-border) dark:bg-white/5"
      data-testid="world-ledger-export"
    >
      <Coins className="h-4 w-4 text-status-warning-text" aria-hidden />
      <span className="text-sm text-secondary">Signed coin history</span>
      <span className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" disabled={busy} onClick={() => void run()}>
          <Download className="mr-2 h-3.5 w-3.5" aria-hidden />
          {busy ? 'Exporting…' : 'Export JSON'}
        </Button>
        <Link
          href="/world/coins"
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-tertiary transition-colors hover:bg-neutral-100 dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2) [@media(pointer:coarse)]:min-h-11"
        >
          View history
        </Link>
      </span>
    </div>
  )
}

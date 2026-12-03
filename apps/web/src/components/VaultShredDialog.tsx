'use client'

/**
 * The erase dialog (spec 27, ENC-1204, ENC-1206, ENC-1210).
 *
 * It says what the erase does before it does it: the key is destroyed first and that is the act,
 * the ciphertext goes after, and the honest limits are stated rather than implied - a copy made
 * earlier, another device, an old block on a flash device. The person types the confirmation word,
 * the dialog runs the same key-first plan the tests run, and the record it shows names this device
 * and the time and claims nothing about anywhere else.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { Callout, Button, Sheet, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { eraseLocalVault } from '@/lib/vault-shred'
import type { PrivateVaultController } from '@/lib/private-vault-controller'

interface ShredNoticeResponse {
  notice: { remainsReadable: string[]; unreadable: string[]; mediumLimit: string }
  confirmWord: string
  record: { id: number; scope: string; at: string; result: string; vaultName: string | null }[]
}

export function VaultShredDialog({
  open,
  ctl,
  onClose,
  onErased,
}: {
  open: boolean
  ctl: PrivateVaultController
  onClose: () => void
  onErased?: () => void
}) {
  const { t } = useAppTranslator()
  const [notice, setNotice] = useState<ShredNoticeResponse | null>(null)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [record, setRecord] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    void (async () => {
      try {
        const loaded = await apiGet<ShredNoticeResponse>('/api/vault/shred')
        if (!cancelled) setNotice(loaded)
      } catch {
        if (!cancelled) setError(t('vault.shred.error'))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, t])

  const erase = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      // The order is the core's: the key is gone before a ciphertext step runs.
      await eraseLocalVault(ctl, typed)
      const proof = await apiSend<{ record: string }>('/api/vault/shred', 'POST', {
        scope: 'vault_reset',
        confirmation: typed,
      })
      setRecord(proof.record)
      setTyped('')
      onErased?.()
    } catch (failure) {
      const code = (failure as { code?: string }).code
      setError(
        code === 'shred.confirm_required' || code === 'confirm_required'
          ? t('vault.shred.confirmWrong')
          : t('vault.shred.error'),
      )
    } finally {
      setBusy(false)
    }
  }, [ctl, typed, t, onErased])

  if (!open) return null

  return (
    <Sheet open={open} onClose={onClose} title={t('vault.shred.title')}>
      <div className="space-y-3">
        <p className="text-sm text-secondary">{t('vault.shred.what')}</p>
        {notice ? (
          <>
            <section className="space-y-1">
              <h4 className="text-sm font-semibold">{t('vault.shred.unreadable')}</h4>
              <ul className="list-disc ps-5 text-sm text-secondary">
                {notice.notice.unreadable.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
            <section className="space-y-1">
              <h4 className="text-sm font-semibold">{t('vault.shred.remains')}</h4>
              <ul className="list-disc ps-5 text-sm text-secondary">
                {notice.notice.remainsReadable.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
            <Callout tone="warning">{notice.notice.mediumLimit}</Callout>
            <TextField
              label={t('vault.shred.typeWord', { word: notice.confirmWord })}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
            />
          </>
        ) : null}
        {error ? <Callout tone="danger">{error}</Callout> : null}
        {record ? <Callout tone="success">{record}</Callout> : null}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t('vault.shred.cancel')}
          </Button>
          <Button
            variant="danger"
            disabled={busy || !notice || typed.trim().toLowerCase() !== notice.confirmWord}
            onClick={() => void erase()}
          >
            {t('vault.shred.action')}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}

'use client'

/**
 * The erase dialog (spec 27, ENC-1204, ENC-1206, ENC-1210).
 *
 * It says what the erase does before it does it: the key is destroyed first and that is the act,
 * the ciphertext goes after, and the honest limits are stated rather than implied - a copy made
 * earlier, another device, an old block on a flash device. The person types the confirmation word,
 * the dialog runs the same key-first plan the tests run, and the proof it shows afterwards is the
 * record the route wrote: the steps that ran in order, the rows each one changed, and a digest the
 * route recomputed. A record that does not check out says so instead of showing a tick.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { Callout, Button, Sheet, TextField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { eraseLocalVault } from '@/lib/vault-shred'
import type { PrivateVaultController } from '@/lib/private-vault-controller'
import '@/ui/lane-catalogs/subsets/src-components--l19-vault-shred'

interface ShredStepView {
  kind: 'key' | 'ciphertext'
  name: string
  rows: number
}

interface ShredProofView {
  valid: boolean
  checked: number
  brokenAt: number | null
  unproven: number
}

interface ShredNoticeResponse {
  notice: { remainsReadable: string[]; unreadable: string[]; mediumLimit: string }
  confirmWord: string
  record: {
    id: number
    scope: string
    at: string
    result: string
    vaultName: string | null
    digest: string | null
  }[]
  proof: ShredProofView
}

interface ShredRunResponse {
  steps: ShredStepView[]
  record: string
  digest: string | null
  proof: ShredProofView
}

interface Proof {
  record: string
  steps: ShredStepView[]
  digest: string | null
  proof: ShredProofView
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
  const [proof, setProof] = useState<Proof | null>(null)
  const [serverCopy, setServerCopy] = useState(false)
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
      const run = await apiSend<ShredRunResponse>('/api/vault/shred', 'POST', {
        scope: 'vault_reset',
        confirmation: typed,
        deleteServerCopy: serverCopy,
      })
      setProof({ record: run.record, steps: run.steps, digest: run.digest, proof: run.proof })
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
  }, [ctl, typed, serverCopy, t, onErased])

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
            <Toggle
              checked={serverCopy}
              onChange={setServerCopy}
              label={t('vault.shred.serverCopy')}
              description={t('vault.shred.serverCopyHint')}
            />
            <TextField
              label={t('vault.shred.typeWord', { word: notice.confirmWord })}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
            />
          </>
        ) : null}
        {error ? <Callout tone="danger">{error}</Callout> : null}
        {proof ? (
          <section className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
            <h4 className="text-sm font-semibold">{t('vault.shred.proof.title')}</h4>
            <p className="text-sm text-secondary">{proof.record}</p>
            <ol className="list-decimal space-y-1 ps-5 text-sm text-secondary">
              {proof.steps.map((step) => (
                <li key={`${step.kind}-${step.name}`}>
                  {step.kind === 'key'
                    ? t('vault.shred.proof.keyStep', { n: step.rows })
                    : t('vault.shred.proof.ciphertextStep', { n: step.rows })}
                </li>
              ))}
            </ol>
            {proof.digest ? (
              <p className="font-mono text-xs text-tertiary">
                {t('vault.shred.proof.digest', { digest: proof.digest.slice(0, 12) })}
              </p>
            ) : null}
            <Callout tone={proof.proof.valid ? 'success' : 'danger'}>
              {proof.proof.valid ? t('vault.shred.proof.verified') : t('vault.shred.proof.broken')}
            </Callout>
            <p className="text-xs text-tertiary">{t('vault.shred.proof.limit')}</p>
          </section>
        ) : null}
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

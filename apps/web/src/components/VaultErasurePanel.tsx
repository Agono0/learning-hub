'use client'

/**
 * Erasing the vault (spec 27 ENC-067, ENC-1204 to ENC-1210).
 *
 * The screen says what erasing does, what it cannot do, and what it has done before. The limit about
 * the storage medium sits above the button rather than in a tooltip, the word is typed and never
 * pre-filled, and the history below is the record the entry asks for: one row per run, no content.
 */
import { useCallback, useEffect, useState } from 'react'
import { ShieldOff } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton, TextField } from '@/ui'
import { MotionSurface } from '@/motion'
import { vaultNameOrNull } from '@learning-hub/core/private-vault/vault-name'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l19-vault-shred'
import '@/ui/lane-catalogs/subsets/src-components--l5v-vault-erase'

interface ShredEntry {
  id: number
  scope: string
  /** The name the person saw when the run happened; null when the row has none. */
  vaultName: string | null
  at: string
  result: 'done' | 'failed'
  /** The digest over the row's own fields, or null for a row written before migration 615. */
  digest: string | null
}

interface ShredChainCheck {
  valid: boolean
  checked: number
  brokenAt: number | null
  unproven: number
}

interface ShredView {
  /** The word the route asks for (`SHRED_CONFIRM_WORD`); the screen never pre-fills it. */
  confirmWord: string
  record: ShredEntry[]
  /** Recomputed over every record by the route: a row edited afterwards breaks it here. */
  proof: ShredChainCheck
}

export function VaultErasurePanel({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [entries, setEntries] = useState<ShredEntry[] | null>(null)
  const [proof, setProof] = useState<ShredChainCheck | null>(null)
  const [readFailed, setReadFailed] = useState(false)
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)
  const [removed, setRemoved] = useState<number | null>(null)
  const [eraseFailed, setEraseFailed] = useState(false)
  const [confirmWord, setConfirmWord] = useState('')

  const load = useCallback(() => {
    apiGet<ShredView>('/api/vault/shred')
      .then((body) => {
        setEntries(body.record)
        setProof(body.proof)
        setConfirmWord(body.confirmWord)
      })
      .catch(() => setReadFailed(true))
  }, [])

  useEffect(load, [load])

  const erase = async () => {
    setBusy(true)
    setEraseFailed(false)
    try {
      const body = await apiSend<{ result: { keysDestroyed: string[] } }>(
        '/api/vault/shred',
        'POST',
        { scope: 'vault_reset', confirmation: word },
      )
      setRemoved(body.result.keysDestroyed.length)
      setWord('')
      load()
    } catch {
      setEraseFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const ready = confirmWord !== '' && word.trim().toLowerCase() === confirmWord && !busy

  return (
    <div className="flex w-full flex-col gap-6">
      <MotionSurface id="settings.form" className="flex flex-col gap-6">
        <PageHeader
          title={t('vault.erase.title')}
          subtitle={t('vault.erase.subtitle')}
          icon={<ShieldOff className="h-5 w-5" />}
        />

        <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
          <p className="text-sm leading-relaxed text-secondary">{t('vault.erase.body')}</p>
          <div className="mt-4">
            <Callout tone="warning" title={t('vault.erase.limit.title')}>
              {t('vault.erase.limit')}
            </Callout>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <TextField
              label={t('vault.erase.field', { word: confirmWord || 'delete' })}
              value={word}
              dir="ltr"
              autoComplete="off"
              onChange={(e) => setWord(e.target.value)}
            />
            <Button variant="secondary" disabled={!ready} onClick={() => void erase()}>
              {t('vault.erase.action')}
            </Button>
          </div>
          {removed !== null ? (
            <p className="mt-3 text-sm text-tertiary">{t('vault.erase.done', { n: removed })}</p>
          ) : null}
          {eraseFailed ? (
            <p role="alert" className="mt-3 text-sm text-danger-text">
              {t('vault.erase.failed')}
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
          <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {t('vault.erase.log.title')}
          </h2>
          {proof && entries && entries.length > 0 ? (
            <p className="mt-2 flex items-center gap-2 text-xs text-tertiary">
              <Badge tone={proof.valid ? 'neutral' : 'warning'}>
                {proof.valid ? t('vault.erase.log.verified') : t('vault.erase.log.broken')}
              </Badge>
              <span>{t('vault.erase.log.checked', { n: proof.checked })}</span>
            </p>
          ) : null}
          {readFailed ? (
            <EmptyState title={t('vault.erase.error.title')}>
              {t('vault.erase.error.body')}
            </EmptyState>
          ) : !entries ? (
            <Skeleton className="mt-3 h-16 w-full rounded-xl" />
          ) : entries.length === 0 ? (
            <p className="mt-2 text-sm text-tertiary">{t('vault.erase.log.empty')}</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-col gap-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm sm:grid sm:grid-cols-[9rem_6rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-3 dark:border-(--hub-border)"
                >
                  <span className="text-secondary break-words">
                    {vaultNameOrNull(entry.vaultName) ?? t('vault.erase.log.unnamed')}
                  </span>
                  <Badge
                    className="self-start sm:justify-self-start"
                    tone={entry.result === 'done' ? 'neutral' : 'warning'}
                  >
                    {entry.result === 'done'
                      ? t('vault.erase.log.done')
                      : t('vault.erase.log.failed')}
                  </Badge>
                  <span className="text-tertiary">
                    {entry.at}
                    {entry.digest ? (
                      <span className="ms-2 font-mono text-xs">
                        {t('vault.erase.log.digest', { digest: entry.digest.slice(0, 12) })}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </MotionSurface>
    </div>
  )
}

'use client'

/**
 * Export and import the private vault as one sealed file (spec 27, ENC-036), in the vault settings.
 *
 * The file is sealed and opened on this device. The export re-encrypts the item set with a passphrase
 * the person types, through the same envelope the product uses for backups, so no title leaves in the
 * clear. The import validates every item before it writes any of them, shows the count first, and asks
 * one question when an id is already in the vault. Items are written through the same `save` the editor
 * uses, so an import meets the same rules as a save; the file's own text is dropped from memory as soon
 * as the import ends.
 */
import { useEffect, useRef, useState } from 'react'
import {
  ARCHIVE_PASSPHRASE_MIN,
  ArchiveError,
  openVaultArchive,
  planArchiveImport,
  resolveArchiveImport,
  sealVaultArchive,
  type ArchiveConflictChoice,
  type ArchiveImportPlan,
  type ArchiveProblem,
  type ArchiveProblemCode,
  type OpenedArchive,
} from '@learning-hub/core/vault-items/sealed-archive'
import type { PrivateVaultController, VaultItem } from '@/lib/private-vault-controller'
import { Button, TextArea, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--vault-archive-S27'

/** A fresh item id for the keep-both answer. `randomUUID` is absent on some old WebViews. */
function newId(): string {
  const c = globalThis.crypto as Crypto | undefined
  if (c?.randomUUID) return c.randomUUID()
  const bytes = new Uint8Array(16)
  c?.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

const REASON_KEYS: Record<ArchiveProblemCode, string> = {
  title_required: 'vaultArchive.import.reason.title_required',
  title_too_long: 'vaultArchive.import.reason.title_too_long',
  body_missing: 'vaultArchive.import.reason.body_missing',
  body_too_long: 'vaultArchive.import.reason.body_too_long',
  id_missing: 'vaultArchive.import.reason.id_missing',
  duplicate_id: 'vaultArchive.import.reason.duplicate_id',
  updated_at_bad: 'vaultArchive.import.reason.updated_at_bad',
  expiry_bad: 'vaultArchive.import.reason.expiry_bad',
}

/** The refusal a person sees for a wrong passphrase and for a changed file is one sentence. */
const REFUSAL_KEYS: Record<string, string> = {
  refused: 'vaultArchive.refused',
  not_an_archive: 'vaultArchive.import.notArchive',
  unsupported_version: 'vaultArchive.import.unsupported',
  too_large: 'vaultArchive.import.tooLarge',
  invalid_items: 'vaultArchive.import.notArchive',
}

export function VaultArchivePanel({
  ctl,
  onImported,
}: {
  ctl: PrivateVaultController
  onImported?: () => void
}) {
  const { t } = useAppTranslator()
  const [items, setItems] = useState<VaultItem[] | null>(null)

  const [passphrase, setPassphrase] = useState('')
  const [confirm, setConfirm] = useState('')
  const [sealing, setSealing] = useState(false)
  const [file, setFile] = useState<string | null>(null)
  const [exportError, setExportError] = useState<'short' | 'mismatch' | 'empty' | null>(null)

  const [text, setText] = useState('')
  const [importPassphrase, setImportPassphrase] = useState('')
  const [opening, setOpening] = useState(false)
  const [opened, setOpened] = useState<OpenedArchive | null>(null)
  const [plan, setPlan] = useState<ArchiveImportPlan | null>(null)
  const [choice, setChoice] = useState<ArchiveConflictChoice | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [problems, setProblems] = useState<ArchiveProblem[]>([])
  const [result, setResult] = useState<{ add: number; replace: number; skipped: number } | null>(
    null,
  )
  const [writing, setWriting] = useState(false)
  const downloadRef = useRef<HTMLAnchorElement | null>(null)

  useEffect(() => {
    let live = true
    void ctl.list().then((rows) => {
      if (live) setItems(rows)
    })
    return () => {
      live = false
    }
  }, [ctl])

  const unlocked = ctl.status() === 'unlocked'

  async function runExport() {
    if (!items || sealing) return
    if (passphrase.length < ARCHIVE_PASSPHRASE_MIN) return setExportError('short')
    if (passphrase !== confirm) return setExportError('mismatch')
    if (items.length === 0) return setExportError('empty')
    setExportError(null)
    setSealing(true)
    try {
      setFile(await sealVaultArchive(items, passphrase))
    } catch (e) {
      setExportError(e instanceof ArchiveError && e.code === 'no_items' ? 'empty' : null)
    } finally {
      setSealing(false)
    }
  }

  function download() {
    if (!file) return
    const url = URL.createObjectURL(new Blob([file], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = t('vaultArchive.export.fileName', {
      date: new Date().toISOString().slice(0, 10),
    })
    a.click()
    URL.revokeObjectURL(url)
  }

  async function chooseFile(input: File | undefined) {
    setImportError(null)
    setOpened(null)
    setPlan(null)
    setProblems([])
    setResult(null)
    if (!input) return
    setText(await input.text())
  }

  async function runOpen() {
    if (opening) return
    if (importPassphrase.length < ARCHIVE_PASSPHRASE_MIN)
      return setImportError('vaultArchive.import.short')
    setOpening(true)
    setImportError(null)
    setProblems([])
    setResult(null)
    try {
      const archive = await openVaultArchive(text, importPassphrase)
      const existing = (await ctl.list()).map((it) => it.id)
      const next = planArchiveImport({ existingIds: existing, incoming: archive.items })
      setOpened(archive)
      setPlan(next)
      setProblems(next.problems)
      setChoice(null)
    } catch (e) {
      const code = e instanceof ArchiveError ? e.code : 'refused'
      if (e instanceof ArchiveError && e.code === 'invalid_items') setProblems(e.problems)
      setImportError(REFUSAL_KEYS[code] ?? 'vaultArchive.refused')
    } finally {
      setOpening(false)
    }
  }

  async function runImport() {
    if (!plan || writing) return
    const resolved = resolveArchiveImport(plan, choice, newId)
    if (!resolved.ok) {
      if (resolved.error === 'cap_exceeded') setImportError('vaultArchive.import.cap')
      if (resolved.error === 'invalid_items') setProblems(resolved.problems ?? [])
      return
    }
    setWriting(true)
    let add = 0
    let replace = 0
    let skipped = 0
    for (const write of resolved.writes) {
      const out = await ctl.save({
        id: write.op === 'replace' ? write.item.id : undefined,
        title: write.item.title,
        body: write.item.body,
        expiry: write.item.expiry ?? null,
      })
      if (!out.ok) skipped += 1
      else if (write.op === 'replace') replace += 1
      else add += 1
    }
    setWriting(false)
    setResult({ add, replace, skipped })
    setOpened(null)
    setPlan(null)
    setChoice(null)
    setText('')
    setImportPassphrase('')
    setItems(await ctl.list())
    if (add + replace > 0) onImported?.()
  }

  const capKey = importError === 'vaultArchive.import.cap'
  const errorText = importError
    ? importError === 'vaultArchive.import.short'
      ? t(importError, { n: ARCHIVE_PASSPHRASE_MIN })
      : capKey
        ? t(importError, { n: plan?.cap ?? 0 })
        : t(importError)
    : null

  return (
    <section className="space-y-3" aria-labelledby="pv-archive-h" data-testid="pv-archive">
      <h4 id="pv-archive-h" className="text-sm font-semibold text-strong">
        {t('vaultArchive.heading')}
      </h4>
      <p className="text-sm text-tertiary">{t('vaultArchive.intro')}</p>
      {!unlocked && <p className="text-sm text-tertiary">{t('vaultArchive.locked')}</p>}

      {unlocked && (
        <>
          <div className="space-y-2" data-testid="pv-archive-export">
            <h5 className="text-xs font-semibold text-strong">
              {t('vaultArchive.export.heading')}
            </h5>
            <p className="text-sm text-secondary" aria-live="polite">
              {t('vaultArchive.export.count', { count: items?.length ?? 0 })}
            </p>
            <TextField
              label={t('vaultArchive.export.passphrase')}
              type="password"
              autoComplete="new-password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
            <TextField
              label={t('vaultArchive.export.confirm')}
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            {exportError && (
              <p className="text-sm text-[var(--danger-text)]" role="alert">
                {exportError === 'short'
                  ? t('vaultArchive.export.short', { n: ARCHIVE_PASSPHRASE_MIN })
                  : t(
                      exportError === 'mismatch'
                        ? 'vaultArchive.export.mismatch'
                        : 'vaultArchive.export.empty',
                    )}
              </p>
            )}
            <Button disabled={sealing} onClick={() => void runExport()}>
              {t(sealing ? 'vaultArchive.export.busy' : 'vaultArchive.export.action')}
            </Button>
            {file && (
              <div className="space-y-1" aria-live="polite">
                <p className="text-sm text-secondary">{t('vaultArchive.export.ready')}</p>
                <p className="text-xs text-tertiary">{t('vaultArchive.export.warning')}</p>
                <a
                  ref={downloadRef}
                  href="#"
                  className="btn btn-secondary inline-flex"
                  onClick={(e) => {
                    e.preventDefault()
                    download()
                  }}
                >
                  {t('vaultArchive.export.download')}
                </a>
              </div>
            )}
          </div>

          <div className="space-y-2" data-testid="pv-archive-import">
            <h5 className="text-xs font-semibold text-strong">
              {t('vaultArchive.import.heading')}
            </h5>
            <p className="text-sm text-tertiary">{t('vaultArchive.import.intro')}</p>
            <label className="btn btn-secondary inline-flex cursor-pointer">
              {t('vaultArchive.import.pick')}
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(e) => {
                  void chooseFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            <TextArea
              label={t('vaultArchive.import.paste')}
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <TextField
              label={t('vaultArchive.import.passphrase')}
              type="password"
              autoComplete="off"
              value={importPassphrase}
              onChange={(e) => setImportPassphrase(e.target.value)}
            />
            <Button disabled={opening || text === ''} onClick={() => void runOpen()}>
              {t(opening ? 'vaultArchive.import.busy' : 'vaultArchive.import.action')}
            </Button>
            {errorText && (
              <p className="text-sm text-[var(--danger-text)]" role="alert">
                {errorText}
              </p>
            )}
            {problems.length > 0 && (
              <ul
                className="list-disc space-y-1 ps-5 text-xs text-tertiary"
                data-testid="pv-archive-problems"
              >
                {problems.slice(0, 10).map((p, i) => (
                  <li key={`${p.index}-${p.field}-${i}`}>
                    {t('vaultArchive.import.problem', {
                      position: p.index + 1,
                      field: p.field,
                      reason: t(REASON_KEYS[p.code]),
                    })}
                  </li>
                ))}
              </ul>
            )}
            {opened && plan && (
              <div className="space-y-2" data-testid="pv-archive-preview">
                <p className="text-sm" aria-live="polite">
                  {t('vaultArchive.import.add', { count: plan.counts.add })}
                </p>
                {plan.counts.replace > 0 && (
                  <p className="text-sm text-secondary">
                    {t('vaultArchive.import.replace', { count: plan.counts.replace })}
                  </p>
                )}
                {plan.question && (
                  <fieldset className="space-y-1">
                    <legend className="text-sm">
                      {t('vaultArchive.import.conflict.question')}
                    </legend>
                    {plan.question.choices.map((c) => (
                      <label
                        key={c}
                        className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
                      >
                        <input
                          type="radio"
                          name="pv-archive-conflict"
                          value={c}
                          checked={choice === c}
                          onChange={() => setChoice(c)}
                        />
                        {t(
                          c === 'replace_all'
                            ? 'vaultArchive.import.conflict.replaceAll'
                            : c === 'keep_both'
                              ? 'vaultArchive.import.conflict.keepBoth'
                              : 'vaultArchive.import.conflict.cancel',
                        )}
                      </label>
                    ))}
                  </fieldset>
                )}
                <Button
                  disabled={writing || (plan.question !== null && choice === null)}
                  onClick={() => void runImport()}
                >
                  {t('vaultArchive.import.write')}
                </Button>
              </div>
            )}
            {result && (
              <div className="space-y-1 text-sm" aria-live="polite">
                <p>{t('vaultArchive.import.done', { count: result.add + result.replace })}</p>
                {result.replace > 0 && (
                  <p className="text-secondary">
                    {t('vaultArchive.import.replaced', { count: result.replace })}
                  </p>
                )}
                {result.skipped > 0 && (
                  <p className="text-secondary">
                    {t('vaultArchive.import.skipped', { count: result.skipped })}
                  </p>
                )}
                <p className="text-tertiary">{t('vaultArchive.import.sourceNote')}</p>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}

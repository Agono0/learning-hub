'use client'
/**
 * Obsidian vault tools for the pages area: download the pages tree as a vault zip, import a
 * vault zip (preview first, then commit the reviewed fingerprint), undo past imports, and
 * manage attachments. Canvases have their own page, linked from here.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import type { Page } from '@learning-hub/core/pages/index'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { useConfirm } from '@/components/ui/use-confirm'
import { FileField } from '@/components/ui/file-field'
import { Button, SelectField } from '@/ui'
import { AttachmentManager } from './AttachmentManager'
import { VaultExportOptions } from './VaultExportOptions'
import {
  commitVault,
  listRuns,
  previewVault,
  undoRun,
  type OnExisting,
  type VaultPreview,
  type VaultRun,
} from '@/lib/vault-api'

/**
 * Atelier look: sections are hairline cards (the same surface the neighbouring panels use),
 * buttons are the shared `Button` (primary for the one action that changes data, secondary for
 * the rest), selects are the shared `SelectField`, and the file picker is `FileField`. The
 * panel lives in the narrow page-tree column, so everything stacks full width and nothing
 * relies on a wide container.
 */
const section =
  'min-w-0 space-y-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)'
const linkBtn = 'btn-secondary min-h-11 flex-1 justify-center text-center'

export function VaultPanel({
  workspaceId,
  pages,
  onImported,
  onInsertEmbed,
}: {
  workspaceId: string
  pages: Page[]
  onImported: () => void
  /** Called with Markdown to put into the open page; omitted when no page is open. */
  onInsertEmbed?: (markdown: string) => void
}) {
  const { ask, confirmDialog } = useConfirm()
  const { t } = createTranslator(useStoredSetting<string>('language.locale'))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [archive, setArchive] = useState<Uint8Array | null>(null)
  const [preview, setPreview] = useState<VaultPreview | null>(null)
  const [onExisting, setOnExisting] = useState<OnExisting>('skip')
  const [parentId, setParentId] = useState('')
  const [runs, setRuns] = useState<VaultRun[]>([])
  const [zipName, setZipName] = useState<string[]>([])

  const reload = useCallback(async () => {
    if (!workspaceId) return
    try {
      setRuns((await listRuns(workspaceId)).runs)
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : String(e), error: true })
    }
  }, [workspaceId])
  useEffect(() => {
    void reload()
  }, [reload])

  async function guarded(fn: () => Promise<void>) {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : String(e), error: true })
    } finally {
      setBusy(false)
    }
  }
  const parent = parentId || null
  const pickZip = (file: File | undefined) =>
    guarded(async () => {
      setPreview(null)
      if (!file) return setArchive(null)
      setZipName([file.name])
      const bytes = new Uint8Array(await file.arrayBuffer())
      setArchive(bytes)
      setPreview((await previewVault(workspaceId, bytes, onExisting, parent)).preview)
    })
  // The preview depends on the options, so changing one asks the server again.
  const repreview = (next: OnExisting, nextParent: string) =>
    guarded(async () => {
      if (!archive) return
      setPreview((await previewVault(workspaceId, archive, next, nextParent || null)).preview)
    })
  const commit = () =>
    guarded(async () => {
      if (!archive || !preview) return
      const r = await commitVault(workspaceId, archive, onExisting, parent, preview.fingerprint)
      setMsg({
        text: t('vault.import.done', {
          pages: r.result.created,
          files: r.result.files,
          canvases: r.result.canvases,
        }),
      })
      setArchive(null)
      setPreview(null)
      setZipName([])
      await reload()
      onImported()
    })
  const undo = (run: VaultRun) =>
    guarded(async () => {
      const ok = await ask({
        title: t('vault.undo.title'),
        description: t('vault.undo.body'),
        confirmLabel: t('vault.undo.confirm'),
        destructive: true,
      })
      if (!ok) return
      try {
        await undoRun(workspaceId, run.id)
      } catch (e) {
        const edited = await ask({
          title: t('vault.undo.editedTitle'),
          description: t('vault.undo.editedBody', {
            reason: e instanceof Error ? e.message : t('vault.undo.editedFallback'),
          }),
          confirmLabel: t('vault.undo.force'),
          destructive: true,
        })
        if (!edited) return
        await undoRun(workspaceId, run.id, true)
      }
      await reload()
      onImported()
    })
  // The select clips a long chosen option in the narrow column, so it is also shown as a hint.
  const existingText = t(`vault.import.${onExisting}`)
  return (
    <details className="mt-3 min-w-0 text-sm" data-testid="vault-panel">
      <summary className="min-h-11 cursor-pointer font-semibold">{t('vault.panel.title')}</summary>
      <div className="min-w-0 space-y-3 pt-2">
        {msg && (
          <p
            role={msg.error ? 'alert' : 'status'}
            className={`break-words rounded-lg border p-2 ${msg.error ? 'border-rose-400' : ''}`}
          >
            {msg.text}
          </p>
        )}
        <section className={section} data-testid="vault-export-section">
          <h3 className="font-semibold">{t('l7.vault.exportTitle')}</h3>
          <VaultExportOptions workspaceId={workspaceId} pages={pages} busy={busy} run={guarded} />
          <div className="flex flex-wrap gap-2">
            <a
              className={linkBtn}
              href={`/p/canvas?workspaceId=${encodeURIComponent(workspaceId)}`}
            >
              {t('vault.canvases.link')}
            </a>
            <a className={linkBtn} href={`/p/print?workspaceId=${encodeURIComponent(workspaceId)}`}>
              {t('vault.print.link')}
            </a>
          </div>
        </section>
        <section className={section} data-testid="vault-import-section">
          <h3 className="font-semibold">{t('l7.vault.importTitle')}</h3>
          <FileField
            label={t('vault.import.file')}
            chooseLabel={t('l7.fileField.choose')}
            emptyLabel={t('l7.fileField.none')}
            accept=".zip,application/zip"
            disabled={busy}
            names={zipName}
            onFiles={(files) => void pickZip(files[0])}
          />
          <SelectField
            label={t('vault.import.existing')}
            title={existingText}
            hint={existingText}
            value={onExisting}
            onChange={(e) => {
              setOnExisting(e.target.value as OnExisting)
              void repreview(e.target.value as OnExisting, parentId)
            }}
          >
            <option value="skip">{t('vault.import.skip')}</option>
            <option value="overwrite">{t('vault.import.overwrite')}</option>
            <option value="copy">{t('vault.import.copy')}</option>
          </SelectField>
          <SelectField
            label={t('vault.import.under')}
            value={parentId}
            onChange={(e) => {
              setParentId(e.target.value)
              void repreview(onExisting, e.target.value)
            }}
          >
            <option value="">{t('vault.import.topLevel')}</option>
            {pages
              .filter((p) => p.workspaceId === workspaceId && p.deletedAt === null)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title || t('vault.untitled')}
                </option>
              ))}
          </SelectField>
          {preview && (
            <div
              role="status"
              className="space-y-2 rounded-lg bg-neutral-100 p-2 dark:bg-(--hub-panel-2)"
              data-testid="vault-preview"
            >
              <p>
                {t('vault.import.preview', {
                  pages: preview.pages.length,
                  files: preview.files.length,
                  canvases: preview.canvases.length,
                })}
                {preview.unresolved.length > 0
                  ? ` ${t('vault.import.unresolved', { count: preview.unresolved.length })}`
                  : ''}
              </p>
              {preview.issues.length > 0 && (
                <ul className="list-disc ps-5 text-xs text-rose-800 dark:text-rose-200">
                  {preview.issues.slice(0, 20).map((i, n) => (
                    <li key={n} className="break-words">
                      {i.path}: {i.message ?? i.reason}
                    </li>
                  ))}
                </ul>
              )}
              <Button
                className="min-h-11 w-full justify-center"
                disabled={busy || preview.pages.length === 0}
                onClick={() => void commit()}
              >
                {t('vault.import.commit', { pages: preview.pages.length })}
              </Button>
            </div>
          )}
        </section>
        <section className={section}>
          <h3 className="font-semibold">{t('vault.history.title')}</h3>
          {runs.length === 0 && <p className="text-xs opacity-70">{t('vault.history.empty')}</p>}
          <ul className="space-y-2">
            {runs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words">
                  {formatMoment(new Date(r.createdAt), currentAppLocale(), 'date-time') ?? ''}:{' '}
                  {t('vault.history.row', { pages: r.pages, files: r.files })}
                  {r.undone ? ` ${t('vault.history.undone')}` : ''}
                </span>
                {!r.undone && (
                  <Button variant="secondary" disabled={busy} onClick={() => void undo(r)}>
                    {t('vault.history.undo')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
        <AttachmentManager
          workspaceId={workspaceId}
          onInsertEmbed={onInsertEmbed}
          onChanged={onImported}
        />
      </div>
      {confirmDialog}
    </details>
  )
}

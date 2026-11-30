'use client'
/**
 * Obsidian vault tools for the pages area: download the pages tree as a vault zip, import a
 * vault zip (preview first, then commit the reviewed fingerprint), undo past imports, and
 * manage attachments. Canvases have their own page, linked from here.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { useConfirm } from '@/components/ui/use-confirm'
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

const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-600'
const field =
  'min-h-11 w-full min-w-0 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600'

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
  const zipInput = useRef<HTMLInputElement>(null)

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
      if (zipInput.current) zipInput.current.value = ''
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
        <VaultExportOptions workspaceId={workspaceId} pages={pages} busy={busy} run={guarded} />
        <a
          className={`${btn} ms-2 inline-block`}
          href={`/p/canvas?workspaceId=${encodeURIComponent(workspaceId)}`}
        >
          {t('vault.canvases.link')}
        </a>
        <a
          className={`${btn} ms-2 inline-block`}
          href={`/p/print?workspaceId=${encodeURIComponent(workspaceId)}`}
        >
          {t('vault.print.link')}
        </a>
        <div className="space-y-2">
          <label className="grid gap-1">
            {t('vault.import.file')}
            <input
              ref={zipInput}
              type="file"
              accept=".zip,application/zip"
              disabled={busy}
              className="min-h-11 w-full min-w-0 text-sm"
              onChange={(e) => void pickZip(e.target.files?.[0])}
            />
          </label>
          <label className="grid gap-1">
            {t('vault.import.existing')}
            <select
              aria-label={t('vault.import.existing')}
              className={field}
              value={onExisting}
              onChange={(e) => {
                setOnExisting(e.target.value as OnExisting)
                void repreview(e.target.value as OnExisting, parentId)
              }}
            >
              <option value="skip">{t('vault.import.skip')}</option>
              <option value="overwrite">{t('vault.import.overwrite')}</option>
              <option value="copy">{t('vault.import.copy')}</option>
            </select>
          </label>
          <label className="grid gap-1">
            {t('vault.import.under')}
            <select
              aria-label={t('vault.import.under')}
              className={field}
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
            </select>
          </label>
          {preview && (
            <div role="status" className="space-y-2" data-testid="vault-preview">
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
              <button
                type="button"
                className={btn}
                disabled={busy || preview.pages.length === 0}
                onClick={() => void commit()}
              >
                {t('vault.import.commit', { pages: preview.pages.length })}
              </button>
            </div>
          )}
        </div>
        <div>
          <h3 className="font-semibold">{t('vault.history.title')}</h3>
          {runs.length === 0 && <p className="text-xs opacity-70">{t('vault.history.empty')}</p>}
          <ul className="space-y-1">
            {runs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-words">
                  {new Date(r.createdAt).toLocaleString()}:{' '}
                  {t('vault.history.row', { pages: r.pages, files: r.files })}
                  {r.undone ? ` ${t('vault.history.undone')}` : ''}
                </span>
                {!r.undone && (
                  <button
                    type="button"
                    className={btn}
                    disabled={busy}
                    onClick={() => void undo(r)}
                  >
                    {t('vault.history.undo')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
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

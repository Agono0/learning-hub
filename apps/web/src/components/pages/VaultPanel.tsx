'use client'
/**
 * Obsidian vault tools for the pages area: download the pages tree as a vault zip, import a
 * vault zip (preview first, then commit the reviewed fingerprint), undo past imports, and
 * manage attachments. Canvases have their own page, linked from here.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import { embedMarkdown } from '@learning-hub/core/vault/embeds'
import { useConfirm } from '@/components/ui/use-confirm'
import {
  commitVault,
  deleteFile,
  downloadVault,
  listFiles,
  listRuns,
  previewVault,
  undoRun,
  uploadFile,
  type OnExisting,
  type VaultFile,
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
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [archive, setArchive] = useState<Uint8Array | null>(null)
  const [preview, setPreview] = useState<VaultPreview | null>(null)
  const [onExisting, setOnExisting] = useState<OnExisting>('skip')
  const [parentId, setParentId] = useState('')
  const [runs, setRuns] = useState<VaultRun[]>([])
  const [files, setFiles] = useState<VaultFile[]>([])
  const zipInput = useRef<HTMLInputElement>(null)

  const reload = useCallback(async () => {
    if (!workspaceId) return
    try {
      const [r, f] = await Promise.all([listRuns(workspaceId), listFiles(workspaceId)])
      setRuns(r.runs)
      setFiles(f.files)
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
        text: `Imported ${r.result.created} pages, ${r.result.files} files, ${r.result.canvases} canvases.`,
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
        title: 'Undo this import?',
        description: 'Pages it created go to the trash. Files and canvases it added are removed.',
        confirmLabel: 'Undo import',
        destructive: true,
      })
      if (!ok) return
      try {
        await undoRun(workspaceId, run.id)
      } catch (e) {
        const edited = await ask({
          title: 'Some imported pages were edited',
          description: `${e instanceof Error ? e.message : 'The import cannot be undone as is.'} Undo anyway and trash them?`,
          confirmLabel: 'Undo anyway',
          destructive: true,
        })
        if (!edited) return
        await undoRun(workspaceId, run.id, true)
      }
      await reload()
      onImported()
    })
  const upload = (list: FileList | null) =>
    guarded(async () => {
      for (const f of Array.from(list ?? []))
        await uploadFile(workspaceId, f.name, new Uint8Array(await f.arrayBuffer()))
      await reload()
    })
  const remove = (f: VaultFile) =>
    guarded(async () => {
      if (
        !(await ask({ title: `Delete ${f.name}?`, confirmLabel: 'Delete file', destructive: true }))
      )
        return
      await deleteFile(workspaceId, f.id)
      await reload()
    })

  return (
    <details className="mt-3 min-w-0 text-sm" data-testid="vault-panel">
      <summary className="min-h-11 cursor-pointer font-semibold">Vault, files and canvases</summary>
      <div className="min-w-0 space-y-3 pt-2">
        {msg && (
          <p
            role={msg.error ? 'alert' : 'status'}
            className={`break-words rounded-lg border p-2 ${msg.error ? 'border-rose-400' : ''}`}
          >
            {msg.text}
          </p>
        )}
        <button
          type="button"
          className={btn}
          disabled={busy || !workspaceId}
          onClick={() => guarded(async () => void (await downloadVault(workspaceId)))}
        >
          Download vault (.zip)
        </button>
        <a
          className={`${btn} ms-2 inline-block`}
          href={`/p/canvas?workspaceId=${encodeURIComponent(workspaceId)}`}
        >
          Canvases
        </a>
        <div className="space-y-2">
          <label className="grid gap-1">
            Import vault (.zip)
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
            When a page already exists
            <select
              aria-label="When a page already exists"
              className={field}
              value={onExisting}
              onChange={(e) => {
                setOnExisting(e.target.value as OnExisting)
                void repreview(e.target.value as OnExisting, parentId)
              }}
            >
              <option value="skip">Skip it</option>
              <option value="overwrite">Overwrite it (keeps a history version)</option>
              <option value="copy">Import a copy</option>
            </select>
          </label>
          <label className="grid gap-1">
            Import under
            <select
              aria-label="Import under"
              className={field}
              value={parentId}
              onChange={(e) => {
                setParentId(e.target.value)
                void repreview(onExisting, e.target.value)
              }}
            >
              <option value="">Top level</option>
              {pages
                .filter((p) => p.workspaceId === workspaceId && p.deletedAt === null)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title || 'Untitled'}
                  </option>
                ))}
            </select>
          </label>
          {preview && (
            <div role="status" className="space-y-2" data-testid="vault-preview">
              <p>
                {preview.pages.length} pages, {preview.files.length} files,{' '}
                {preview.canvases.length} canvases
                {preview.unresolved.length > 0
                  ? `, ${preview.unresolved.length} links with no target`
                  : ''}
                .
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
                Import {preview.pages.length} pages
              </button>
            </div>
          )}
        </div>
        <div>
          <h3 className="font-semibold">Import history</h3>
          {runs.length === 0 && <p className="text-xs opacity-70">No imports yet.</p>}
          <ul className="space-y-1">
            {runs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-words">
                  {new Date(r.createdAt).toLocaleString()}: {r.pages} pages, {r.files} files
                  {r.undone ? ' (undone)' : ''}
                </span>
                {!r.undone && (
                  <button
                    type="button"
                    className={btn}
                    disabled={busy}
                    onClick={() => void undo(r)}
                  >
                    Undo
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-semibold">Attachments</h3>
          <label className="grid gap-1">
            Add files
            <input
              type="file"
              multiple
              disabled={busy}
              className="min-h-11 w-full min-w-0 text-sm"
              onChange={(e) => void upload(e.target.files)}
            />
          </label>
          <ul className="mt-2 space-y-1">
            {files.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-all">{f.name}</span>
                {onInsertEmbed && (
                  <button
                    type="button"
                    className={btn}
                    onClick={() => onInsertEmbed(embedMarkdown(f.id, f.name))}
                  >
                    Embed in page
                  </button>
                )}
                <button
                  type="button"
                  className={btn}
                  disabled={busy}
                  onClick={() => void remove(f)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {confirmDialog}
    </details>
  )
}

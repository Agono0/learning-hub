'use client'
/**
 * The attachment list in the vault panel: upload (picker or drag and drop), rename, delete,
 * and clean up files nothing uses. Usage comes from the server (`files?usage=1`): a file is
 * an orphan when no page body and no canvas card points at it, so deleting it breaks nothing.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { embedMarkdown } from '@learning-hub/core/vault/embeds'
import { useConfirm } from '@/components/ui/use-confirm'
import { FileField } from '@/components/ui/file-field'
import { Button } from '@/ui'
import {
  deleteFile,
  listFilesWithUsage,
  renameFile,
  uploadFile,
  type VaultFile,
  type VaultFileUsage,
} from '@/lib/vault-api'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

/** Human size: 1.5 KB, 3.2 MB. Plain math, no locale dependence in the unit. */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

export function AttachmentManager({
  workspaceId,
  onInsertEmbed,
  onChanged,
}: {
  workspaceId: string
  onInsertEmbed?: (markdown: string) => void
  onChanged?: () => void
}) {
  const { ask, confirmDialog } = useConfirm()
  const { t } = useAppTranslator()
  const [files, setFiles] = useState<VaultFile[]>([])
  const [usage, setUsage] = useState<Map<string, VaultFileUsage>>(new Map())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [over, setOver] = useState(false)

  const reload = useCallback(async () => {
    if (!workspaceId) return
    try {
      const r = await listFilesWithUsage(workspaceId)
      setFiles(r.files)
      setUsage(new Map(r.usage.map((u) => [u.fileId, u])))
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.attachmentChange'))
    }
  }, [workspaceId])
  useEffect(() => {
    void reload()
  }, [reload])

  async function guarded(fn: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await fn()
      await reload()
      onChanged?.()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.attachmentChange'))
    } finally {
      setBusy(false)
    }
  }
  const upload = (list: FileList | File[] | null) =>
    guarded(async () => {
      for (const f of Array.from(list ?? []))
        await uploadFile(workspaceId, f.name, new Uint8Array(await f.arrayBuffer()))
    })
  const orphans = files.filter((f) => {
    const u = usage.get(f.id)
    return u && u.pages.length === 0 && u.canvases.length === 0
  })
  const remove = (f: VaultFile) =>
    guarded(async () => {
      const u = usage.get(f.id)
      const used = (u?.pages.length ?? 0) + (u?.canvases.length ?? 0)
      const ok = await ask({
        title: t('vault.file.deleteTitle', { name: f.name }),
        description: used > 0 ? t('vault.file.deleteUsed', { count: used }) : undefined,
        confirmLabel: t('vault.file.deleteConfirm'),
        destructive: true,
      })
      if (ok) await deleteFile(workspaceId, f.id)
    })
  const removeOrphans = () =>
    guarded(async () => {
      const ok = await ask({
        title: t('vault.files.orphansTitle', { count: orphans.length }),
        description: t('vault.files.orphansBody'),
        confirmLabel: t('vault.files.orphansConfirm'),
        destructive: true,
      })
      if (ok) for (const f of orphans) await deleteFile(workspaceId, f.id)
    })
  const saveName = () =>
    guarded(async () => {
      if (editing && editing.name.trim()) await renameFile(workspaceId, editing.id, editing.name)
      setEditing(null)
    })

  return (
    <div data-testid="attachment-manager">
      <h3 className="font-semibold">{t('vault.files.title')}</h3>
      {error && (
        <p
          dir="auto"
          role="alert"
          className="mb-2 break-words rounded-lg border border-rose-400 p-2"
        >
          {error}
        </p>
      )}
      <div
        data-testid="attachment-drop"
        className={`rounded-xl border border-dashed p-3 ${over ? 'border-(--ac-strong) bg-(--ac-soft)' : 'border-neutral-300 dark:border-(--hub-border)'}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          void upload(e.dataTransfer.files)
        }}
      >
        <FileField
          label={t('vault.files.add')}
          chooseLabel={t('l7.fileField.chooseMany')}
          emptyLabel={t('l7.fileField.none')}
          moreLabel={(first, rest) => t('l7.fileField.more', { first, count: rest })}
          multiple
          disabled={busy}
          onFiles={(files) => void upload(files)}
        />
        <p className="mt-2 text-xs opacity-70">{t('vault.files.dropHint')}</p>
      </div>
      {orphans.length > 0 && (
        <Button
          variant="secondary"
          className="mt-2 min-h-11"
          disabled={busy}
          onClick={() => void removeOrphans()}
        >
          {t('vault.files.orphansButton', { count: orphans.length })}
        </Button>
      )}
      <ul className="mt-2 space-y-2">
        {files.map((f) => {
          const u = usage.get(f.id)
          const isOrphan = !!u && u.pages.length === 0 && u.canvases.length === 0
          return (
            <li
              key={f.id}
              className="min-w-0 rounded-lg border border-neutral-200 p-2 dark:border-neutral-700"
            >
              {editing?.id === f.id ? (
                <div className="flex flex-wrap gap-2">
                  <input
                    aria-label={t('vault.files.nameLabel')}
                    dir="auto"
                    className="input min-h-11 min-w-0 flex-1"
                    value={editing.name}
                    onChange={(e) => setEditing({ id: f.id, name: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void saveName()
                      if (e.key === 'Escape') setEditing(null)
                    }}
                  />
                  <Button
                    variant="secondary"
                    className="min-h-11"
                    disabled={busy}
                    onClick={() => void saveName()}
                  >
                    {t('vault.files.saveName')}
                  </Button>
                  <Button variant="secondary" className="min-h-11" onClick={() => setEditing(null)}>
                    {t('vault.files.cancel')}
                  </Button>
                </div>
              ) : (
                <span className="break-all font-medium" dir="auto">
                  {f.name}
                </span>
              )}
              <p className="text-xs opacity-70">
                {formatBytes(f.bytes)}
                {' · '}
                {isOrphan
                  ? t('vault.files.unused')
                  : t('vault.files.usedIn', {
                      pages: u?.pages.length ?? 0,
                      canvases: u?.canvases.length ?? 0,
                    })}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {onInsertEmbed && (
                  <Button
                    variant="secondary"
                    className="min-h-11"
                    onClick={() => onInsertEmbed(embedMarkdown(f.id, f.name))}
                  >
                    {t('vault.files.embed')}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  className="min-h-11"
                  disabled={busy}
                  onClick={() => setEditing({ id: f.id, name: f.name })}
                >
                  {t('vault.files.rename')}
                </Button>
                <Button
                  variant="secondary"
                  className="min-h-11"
                  disabled={busy}
                  onClick={() => void remove(f)}
                >
                  {t('vault.files.delete')}
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      {confirmDialog}
    </div>
  )
}

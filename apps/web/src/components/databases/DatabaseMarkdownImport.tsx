'use client'
import React, { useRef, useState } from 'react'
import { decodeUtf8 } from '@learning-hub/core/import/encoding'
import type { DatabaseState } from '@learning-hub/core/databases/types'
import { convertNotionFiles, readNotionZip } from '@learning-hub/core/databases/import-notion'
import {
  importMarkdownFiles,
  undoImportRun,
  type MarkdownFileInput,
  type MarkdownImportPreview,
} from '@/lib/databases-api'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type T = (key: string, params?: Record<string, string | number>) => string

/** Literal keys (not built from the reason) so the catalog scan sees every one. */
const ISSUE_KEYS: Record<string, string> = {
  not_markdown: 'database.markdown.issue.not_markdown',
  too_large: 'database.markdown.issue.too_large',
  frontmatter_unclosed: 'database.markdown.issue.frontmatter_unclosed',
  bad_value: 'database.markdown.issue.bad_value',
  unmapped_key: 'database.markdown.issue.unmapped_key',
}

/**
 * DBS-306: Markdown files (several, or a whole folder such as an Obsidian
 * vault) become rows of this database. Two steps like every other import:
 * the server previews (counts, per-file issues, whether a Frontmatter
 * property will be added), then commits the reviewed fingerprint. Undo goes
 * through the same import history as CSV (DBS-314).
 */
export function DatabaseMarkdownImport({
  database,
  databaseId,
  scope,
  t,
  changed,
}: {
  /** Current state, so Notion multi-select columns are recognised by property name. */
  database: DatabaseState
  databaseId: string
  scope: string
  t: T
  changed: () => void
}) {
  const [files, setFiles] = useState<MarkdownFileInput[]>([])
  const [preview, setPreview] = useState<MarkdownImportPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [runId, setRunId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const multi = useRef<HTMLInputElement>(null)
  const folder = useRef<HTMLInputElement>(null)
  const notion = useRef<HTMLInputElement>(null)

  async function pick(list: FileList | null) {
    if (!list || list.length === 0) return
    setBusy(true)
    setMessage(null)
    setPreview(null)
    setRunId(null)
    try {
      const picked: MarkdownFileInput[] = []
      for (const f of Array.from(list)) {
        // Folder picks carry a relative path; the planner strips folders for the title.
        const name = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
        const decoded = decodeUtf8(new Uint8Array(await f.arrayBuffer()))
        picked.push({ name, text: decoded.ok ? decoded.text : '' })
      }
      setFiles(picked)
      setPreview(await importMarkdownFiles(databaseId, scope, picked))
    } catch (e) {
      setMessage({ text: writeFailureText(e, 'failure.what.change'), error: true })
    } finally {
      setBusy(false)
      if (multi.current) multi.current.value = ''
      if (folder.current) folder.current.value = ''
    }
  }
  /** DBS-307: a Notion export zip is read here, converted, then previewed like any Markdown files. */
  async function pickNotion(f: File | undefined) {
    if (!f) return
    setBusy(true)
    setMessage(null)
    setPreview(null)
    setRunId(null)
    try {
      const exported = readNotionZip(new Uint8Array(await f.arrayBuffer()))
      const converted = convertNotionFiles(exported.files, database)
      setFiles(converted)
      setPreview(await importMarkdownFiles(databaseId, scope, converted))
      if (exported.csvFiles + exported.assets > 0)
        setMessage({
          text: t('database.notion.skipped', {
            csv: exported.csvFiles ?? 0,
            assets: exported.assets ?? 0,
          }),
        })
    } catch (e) {
      setMessage({ text: writeFailureText(e, 'failure.what.change'), error: true })
    } finally {
      setBusy(false)
      if (notion.current) notion.current.value = ''
    }
  }
  async function commit() {
    if (!preview) return
    setBusy(true)
    setMessage(null)
    try {
      const r = await importMarkdownFiles(databaseId, scope, files, preview.plan.fingerprint)
      setRunId(r.runId ?? null)
      setMessage({ text: t('database.markdown.done', { rows: r.plan.rows.length ?? 0 }) })
      setPreview(null)
      setFiles([])
      changed()
    } catch (e) {
      setMessage({ text: writeFailureText(e, 'failure.what.change'), error: true })
    } finally {
      setBusy(false)
    }
  }
  async function undo() {
    if (!runId) return
    setBusy(true)
    try {
      await undoImportRun(databaseId, scope, runId, true)
      setRunId(null)
      setMessage({ text: t('database.markdown.undone') })
      changed()
    } catch (e) {
      setMessage({ text: writeFailureText(e, 'failure.what.change'), error: true })
    } finally {
      setBusy(false)
    }
  }
  const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-600'
  const input =
    'min-h-11 w-full min-w-0 max-w-full text-sm file:me-2 file:min-h-11 file:rounded-lg file:border file:bg-transparent file:px-2'
  return (
    <details className="min-w-0 text-sm" data-testid="markdown-import">
      <summary className="min-h-11 cursor-pointer font-semibold">
        {t('database.markdown.title')}
      </summary>
      <div className="min-w-0 space-y-2 pt-2">
        <p className="text-xs opacity-80">{t('database.markdown.help')}</p>
        <label className="grid gap-1">
          {t('database.markdown.files')}
          <input
            ref={multi}
            type="file"
            multiple
            accept=".md,.markdown,text/markdown"
            disabled={busy}
            className={input}
            onChange={(e) => void pick(e.target.files)}
          />
        </label>
        <label className="grid gap-1">
          {t('database.markdown.folder')}
          <input
            ref={folder}
            type="file"
            // Non-standard but supported by every current browser; falls back to a plain picker.
            {...({ webkitdirectory: '' } as Record<string, string>)}
            disabled={busy}
            className={input}
            onChange={(e) => void pick(e.target.files)}
          />
        </label>
        <label className="grid gap-1">
          {t('database.notion.zip')}
          <input
            ref={notion}
            type="file"
            accept=".zip,application/zip"
            disabled={busy}
            className={input}
            onChange={(e) => void pickNotion(e.target.files?.[0])}
          />
        </label>
        {preview && (
          <div className="space-y-2" role="status">
            <p>{t('database.markdown.preview', { rows: preview.plan.rows.length ?? 0 })}</p>
            {preview.plan.needsFrontmatterProperty && (
              <p className="text-xs">{t('database.markdown.frontmatter')}</p>
            )}
            {preview.plan.issues.length > 0 && (
              <ul className="list-disc ps-5 text-xs text-rose-800 dark:text-rose-200">
                {preview.plan.issues.slice(0, 20).map((i, n) => (
                  <li key={n} className="break-words">
                    {i.file}:{' '}
                    {t(ISSUE_KEYS[i.reason] ?? 'database.markdown.issue.bad_value', {
                      key: i.key ?? '',
                    })}
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className={btn}
              disabled={busy || preview.plan.rows.length === 0}
              onClick={() => void commit()}
            >
              {t('database.markdown.commit', { rows: preview.plan.rows.length ?? 0 })}
            </button>
          </div>
        )}
        {runId && (
          <button type="button" className={btn} disabled={busy} onClick={() => void undo()}>
            {t('database.markdown.undo')}
          </button>
        )}
        {message && (
          <p
            role={message.error ? 'alert' : 'status'}
            className={`break-words ${message.error ? 'text-rose-800 dark:text-rose-200' : ''}`}
          >
            {message.text}
          </p>
        )}
      </div>
    </details>
  )
}

'use client'

/**
 * Import a folder of text files on `/ingest` (spec 17.25, RLS-007).
 *
 * The person picks a folder, the panel reads each file as bytes and hands them to
 * `planFolderImport`, and the preview says what will happen before anything is created: how many
 * captures, how many identical files were kept once, and why each skipped file was skipped. Files
 * are only read; nothing writes back to the folder (rule 3).
 *
 * Encoding is decided by the module, not by the browser: a BOM wins, valid UTF-8 is read as UTF-8,
 * and only bytes that are not valid UTF-8 fall back to Windows-1256, which is what an Arabic file
 * saved on an old Windows machine needs. The panel shows which encoding each file got, because a
 * wrong guess is visible in the preview and not after the import.
 */
import { useCallback, useRef, useState } from 'react'

import {
  MAX_FILES,
  planFolderImport,
  previewFolderImport,
  type FolderFile,
  type FolderPlan,
} from '@learning-hub/core/capture/folder-import'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'

const REASON_KEY: Record<string, string> = {
  'not-text': 'capture.files.reason.not-text',
  'too-large': 'capture.files.reason.too-large',
  empty: 'capture.files.reason.empty',
  undecodable: 'capture.files.reason.undecodable',
}

export function FolderImportPanel({ onCaptured }: { onCaptured?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [plan, setPlan] = useState<FolderPlan | null>(null)
  const [status, setStatus] = useState<'idle' | 'reading' | 'importing' | 'done' | 'failed'>('idle')
  const [imported, setImported] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const choose = useCallback(async (list: FileList | null) => {
    if (!list || list.length === 0) return
    setStatus('reading')
    const files: FolderFile[] = []
    for (const file of Array.from(list).slice(0, MAX_FILES)) {
      const bytes = new Uint8Array(await file.arrayBuffer())
      // The folder path is what the picker gave: `webkitRelativePath` when it exists.
      const path = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
      files.push({ path, bytes })
    }
    setPlan(planFolderImport(files))
    setStatus('idle')
  }, [])

  const run = async () => {
    if (!plan || plan.captures.length === 0) return
    setStatus('importing')
    let count = 0
    try {
      for (const capture of plan.captures) {
        await apiSend('/api/hud/capture', 'POST', {
          text: capture.text,
          sourceTitle: capture.title,
        })
        count += 1
      }
      setImported(count)
      setStatus('done')
      onCaptured?.()
    } catch {
      setImported(count)
      setStatus('failed')
    }
  }

  const preview = plan === null ? null : previewFolderImport(plan)

  return (
    <div className="space-y-3">
      <p className="text-sm opacity-80">{t('capture.files.hint')}</p>

      <Button variant="secondary" onClick={() => inputRef.current?.click()}>
        {t('capture.files.choose')}
      </Button>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="sr-only"
        // A folder picker: the attribute is non-standard but supported by every browser that has one.
        {...{ webkitdirectory: '', directory: '' }}
        onChange={(e) => void choose(e.target.files)}
      />

      {status === 'reading' && <p className="text-sm opacity-70">{t('capture.files.hint')}…</p>}

      {preview !== null && (
        <div className="space-y-2">
          <Callout tone="neutral">
            {t('capture.files.preview', { count: preview.willImport })}
          </Callout>
          {preview.duplicates > 0 && (
            <Callout tone="warning">
              {t('capture.files.duplicates', { count: preview.duplicates })}
            </Callout>
          )}
          {plan !== null && plan.failed.length > 0 && (
            <div className="text-sm">
              <p>{t('capture.files.skipped', { count: plan.failed.length })}</p>
              <ul className="mt-1 space-y-1 text-xs opacity-80">
                {plan.failed.slice(0, 8).map((failure) => (
                  <li key={failure.path}>
                    {failure.path}:{' '}
                    {t(REASON_KEY[failure.reason] ?? 'capture.files.reason.undecodable')}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {plan !== null && plan.notRead > 0 && (
            <p className="text-xs opacity-70">
              {t('capture.files.skipped', { count: plan.notRead })}
            </p>
          )}
          {plan !== null && plan.captures.length > 0 && (
            <ul className="space-y-1 text-xs opacity-80">
              {plan.captures.slice(0, 10).map((capture) => (
                <li key={capture.path}>
                  {capture.title} · {capture.encoding}
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-2">
            <Button
              loading={status === 'importing'}
              disabled={preview.willImport === 0}
              onClick={() => void run()}
            >
              {t('capture.files.import')}
            </Button>
            {status === 'done' && (
              <span className="text-sm opacity-80">
                {t('capture.files.done', { count: imported })}
              </span>
            )}
            {status === 'failed' && (
              <span role="alert" className="text-sm text-danger-text">
                {t('capture.quick.failed')}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

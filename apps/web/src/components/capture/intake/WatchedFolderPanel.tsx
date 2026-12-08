'use client'

/**
 * Watched folders on `/ingest` (spec 17.12, WFD-001 to WFD-005).
 *
 * A person points at a folder, the panel says which files a watch would pick up, and a folder it
 * cannot read says why. The verdict for every file is the module's own - `classify` and
 * `scanSummary` from `@learning-hub/core` (`packages/core/src/watch`) - so the screen and the rules
 * cannot drift apart. Before this panel nothing under `apps` could reach that module at all.
 *
 * Two things this surface is built to keep true, because they are the whole value of the feature:
 *
 * - Nothing is read into the library before the person confirms. Choosing a folder reads names,
 *   sizes and modification times only; the bytes are read when Import runs, and only for the files
 *   the preview listed. The watch the picker creates starts off (`newWatch`), so pointing at a
 *   folder is not by itself a decision to import it.
 * - A folder that cannot be read says why. A failed read renders `failureLine`'s sentence and the
 *   one action it names, never an empty list: an empty list is exactly what a person would misread
 *   as "there is nothing here".
 *
 * The copy is the catalog's, not this file's. The four failure sentences and the two actions are
 * `a16.watch.*`; the chooser, the preview count and the import line are the folder-import ones
 * (`capture.files.*`), because they say the same thing and a second set of words for the same act is
 * how two screens start disagreeing.
 *
 * The module is imported by its path rather than from the barrel: the barrel now re-exports it
 * (`packages/core/src/index.ts`, and `tests/watch-barrel.test.ts` holds that), but a client panel
 * that imports the barrel pulls the whole of `core` into the browser bundle, which is why every
 * other capture surface imports `@learning-hub/core/capture` the same way.
 */
import { useCallback, useMemo, useRef, useState } from 'react'

import {
  classify,
  failureLine,
  healthyWatch,
  newWatch,
  onScanFailure,
  pauseWatch,
  scanSummary,
  watchRemovalCounts,
  watchRemovalPlan,
  type FailureKind,
  type RemovalCounts,
  type ScanFile,
  type WatchConfig,
  type WatchHealth,
} from '@learning-hub/core/watch/index'
import { CAPTURE_FILE_MAX_BYTES } from '@learning-hub/core/capture'
import { apiSend } from '@/lib/transport'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import {
  appendWatchFileRecords,
  decodeWatchFileRecords,
  encodeWatchFileRecords,
  type WatchFileRecord,
} from '@learning-hub/core/settings/watch-defaults'
import { Button, Callout, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'

/** The File System Access surface this panel uses, typed here rather than assumed of the DOM lib. */
interface DirectoryHandleLike {
  name: string
  values(): AsyncIterableIterator<FileHandleLike>
}

interface FileHandleLike {
  kind: 'file' | 'directory'
  name: string
  getFile(): Promise<File>
}

type PickerWindow = Window & {
  showDirectoryPicker?: (options?: { mode?: 'read' }) => Promise<DirectoryHandleLike>
}

/** One file the folder offered. `read` is deferred until the person confirms the import. */
interface PickedFile {
  path: string
  name: string
  size: number
  modifiedAt: number
  /** The previous look at the same path, which is what the scan's stability rule compares against. */
  previous: { size: number; modifiedAt: number } | null
  read: () => Promise<File>
}

/**
 * The formats this surface can hand to `/api/hud/capture`, which takes text. The scan accepts more
 * than that - pdf, docx, epub, images, audio - and those are reported as skipped here rather than
 * counted as captures this panel would not actually send.
 */
const TEXT_EXTENSIONS = ['md', 'markdown', 'txt', 'html', 'htm']

const FAILURE_KEY: Record<FailureKind, string> = {
  folder_missing: 'a16.watch.failure.folderMissing',
  permission_revoked: 'a16.watch.failure.permissionRevoked',
  drive_unmounted: 'a16.watch.failure.driveUnmounted',
  folder_replaced_by_file: 'a16.watch.failure.folderReplacedByFile',
}

const ACTION_KEY: Record<ReturnType<typeof failureLine>['action'], string> = {
  choose_folder_again: 'a16.watch.action.chooseFolderAgain',
  pause: 'a16.watch.action.pause',
}

/**
 * The browser's own errors, as the module's four cases. Nothing here invents a case it cannot see:
 * an error that matches none of them is reported as the folder being gone, which is the one a person
 * can act on by choosing again.
 */
export function failureFromError(error: unknown): FailureKind {
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String((error as { name: unknown }).name)
      : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'permission_revoked'
  if (name === 'NotReadableError') return 'drive_unmounted'
  if (name === 'TypeMismatchError') return 'folder_replaced_by_file'
  return 'folder_missing'
}

function extensionOf(path: string): string {
  const name = path.split('/').pop() ?? path
  return name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : ''
}

function isText(path: string): boolean {
  return TEXT_EXTENSIONS.includes(extensionOf(path))
}

/** One look at the folder: names, sizes and times, no bytes read. */
async function look(handle: DirectoryHandleLike): Promise<Omit<PickedFile, 'previous'>[]> {
  const out: Omit<PickedFile, 'previous'>[] = []
  for await (const entry of handle.values()) {
    if (entry.kind !== 'file') continue
    const file = await entry.getFile()
    out.push({
      path: `${handle.name}/${entry.name}`,
      name: entry.name,
      size: file.size,
      modifiedAt: file.lastModified,
      read: () => entry.getFile(),
    })
  }
  return out
}

/**
 * Two looks, a moment apart: the scan's stability rule is "unchanged since the last look", and one
 * look cannot show that. A file written in the last ten seconds is still reported as still writing
 * by `classify` whatever this does, which is the rule working rather than a gap here.
 */
async function readFolder(handle: DirectoryHandleLike): Promise<PickedFile[]> {
  const first = await look(handle)
  const second = await look(handle)
  const previous = new Map(first.map((entry) => [entry.path, entry]))
  return second.map((entry) => {
    const before = previous.get(entry.path) ?? null
    return {
      ...entry,
      previous: before === null ? null : { size: before.size, modifiedAt: before.modifiedAt },
    }
  })
}

export function WatchedFolderPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [watch, setWatch] = useState<WatchConfig | null>(null)
  const [health, setHealth] = useState<WatchHealth>(healthyWatch)
  const [files, setFiles] = useState<PickedFile[] | null>(null)
  const [failure, setFailure] = useState<FailureKind | null>(null)
  const [status, setStatus] = useState<'idle' | 'reading' | 'importing' | 'done' | 'failed'>('idle')
  const [imported, setImported] = useState(0)
  /** What this watch has imported, so removal can count it and forget it (WFD-006). */
  /**
   * The file records live in the registered `watch.files` setting, one JSON object per entry
   * (`@learning-hub/core/settings/watch-defaults`), so they survive a reload and are capped at 500
   * with the oldest evicted. This panel keeps no second copy of them.
   */
  const storedRecords = useStoredSetting<string[]>('watch.files')
  const records = useMemo(() => decodeWatchFileRecords(storedRecords), [storedRecords])
  /** Non-null while the removal question is open, carrying the counts it must show first. */
  const [removal, setRemoval] = useState<RemovalCounts | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  /** What a scan would take from this folder, of the formats this surface can actually send. */
  const plan = (() => {
    if (files === null) return null
    const now = Date.now()
    const options = { now, maxBytes: CAPTURE_FILE_MAX_BYTES }
    const scanFiles: ScanFile[] = files.map((file) => ({
      path: file.path,
      size: file.size,
      modifiedAt: file.modifiedAt,
      previousSize: file.previous?.size ?? null,
      previousModifiedAt: file.previous?.modifiedAt ?? null,
    }))
    const summary = scanSummary(scanFiles, options)
    const sendable = files.filter(
      (file, index) => isText(file.path) && classify(scanFiles[index], options).import,
    )
    return { summary, sendable }
  })()

  const readHandle = useCallback(async (handle: DirectoryHandleLike) => {
    setStatus('reading')
    setFailure(null)
    try {
      const entries = await readFolder(handle)
      setFiles(entries)
      setWatch(newWatch({ id: handle.name, pathLabel: handle.name, createdAt: Date.now() }).watch)
      setHealth(healthyWatch())
      setStatus('idle')
    } catch (error) {
      // A folder that cannot be read says why. It never falls through to an empty list.
      const kind = failureFromError(error)
      setFiles(null)
      setFailure(kind)
      setHealth((current) => onScanFailure(current, kind, Date.now()).health)
      setStatus('idle')
    }
  }, [])

  const pick = useCallback(async () => {
    const picker = (window as PickerWindow).showDirectoryPicker
    if (picker === undefined) {
      inputRef.current?.click()
      return
    }
    try {
      await readHandle(await picker.call(window, { mode: 'read' }))
    } catch (error) {
      const name =
        typeof error === 'object' && error !== null && 'name' in error
          ? String((error as { name: unknown }).name)
          : ''
      // Closing the picker is not a failure; anything else is, and says which case it is.
      if (name === 'AbortError') return
      const kind = failureFromError(error)
      setFailure(kind)
      setFiles(null)
      setHealth((current) => onScanFailure(current, kind, Date.now()).health)
    }
  }, [readHandle])

  const chooseFromInput = useCallback((list: FileList | null) => {
    if (list === null || list.length === 0) return
    const entries: PickedFile[] = Array.from(list).map((file) => ({
      path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
      name: file.name,
      size: file.size,
      modifiedAt: file.lastModified,
      // The input hands over one look, so nothing here claims a file was seen twice.
      previous: null,
      read: async () => file,
    }))
    setFiles(entries)
    setWatch(newWatch({ id: 'picked', pathLabel: 'picked', createdAt: Date.now() }).watch)
    setHealth(healthyWatch())
    setFailure(null)
    setStatus('idle')
  }, [])

  const run = async () => {
    if (plan === null || plan.sendable.length === 0) return
    setStatus('importing')
    let count = 0
    try {
      for (const file of plan.sendable) {
        const text = await (await file.read()).text()
        await apiSend('/api/hud/capture', 'POST', { text, sourceTitle: file.name })
        count += 1
      }
      setImported(count)
      const watchId = watch?.id ?? 'picked'
      const importedAt = Date.now()
      writeStoredSetting(
        'watch.files',
        appendWatchFileRecords(
          storedRecords,
          plan.sendable.map(
            (file): WatchFileRecord => ({
              watchId,
              path: file.path,
              size: file.size,
              modifiedAt: file.modifiedAt,
              importedAt,
            }),
          ),
        ),
      )
      setStatus('done')
    } catch {
      setImported(count)
      setStatus('failed')
    }
  }

  /**
   * WFD-006: one question, two choices, the counts before anything happens. What removal takes away
   * is the watch and its file records - never a library item. `watchRemovalPlan` says which records
   * go (`deleteItems`) and which sources it must not touch (`untouched`); a re-added folder therefore
   * imports its files again as new. `afterRemoval` answers the same question as a count and has no
   * place to render yet, so the write below applies the plan's own filter rather than a second rule.
   */
  /** The records this watch owns, which is what the question is about. */
  const mine = useMemo(
    () => (watch === null ? [] : records.filter((record) => record.watchId === watch.id)),
    [records, watch],
  )

  const removeWatch = () => {
    if (watch === null) return
    const plan = watchRemovalPlan(
      'remove',
      mine.map((record) => ({ id: record.path, edited: false, source: 'watch' as const })),
    )
    writeStoredSetting(
      'watch.files',
      encodeWatchFileRecords(
        records.filter((record) => !plan.deleteItems.includes(record.path)),
      ),
    )
    setRemoval(null)
    pause()
  }

  /** Pausing stops the watch where it is: the folder is let go, and nothing on disk is touched. */
  const pause = () => {
    setHealth((current) => pauseWatch(current))
    setFiles(null)
    setWatch(null)
    setStatus('idle')
  }

  return (
    <Panel title={t('a16.watch.panel.title')}>
      <p className="text-sm opacity-80">{t('a16.watch.panel.hint')}</p>

      {failure !== null && (
        <Callout tone="danger">
          <p>{t(FAILURE_KEY[failure])}</p>
          <div className="mt-2">
            <Button
              variant="secondary"
              onClick={() => {
                if (failureLine(failure).action === 'pause') pause()
                else void pick()
              }}
            >
              {t(ACTION_KEY[failureLine(failure).action])}
            </Button>
          </div>
        </Callout>
      )}

      {failure === null && plan === null && (
        <div className="mt-2">
          <Button variant="secondary" loading={status === 'reading'} onClick={() => void pick()}>
            {t('capture.files.choose')}
          </Button>
        </div>
      )}

      {failure === null && plan !== null && (
        <div className="mt-2 space-y-2">
          {watch !== null && <p className="text-xs opacity-70">{watch.pathLabel}</p>}
          <Callout tone="neutral">
            {t('capture.files.preview', { count: plan.sendable.length })}
          </Callout>
          {plan.sendable.length > 0 && (
            <ul className="space-y-1 text-xs opacity-80">
              {plan.sendable.slice(0, 10).map((file) => (
                <li key={file.path}>{file.name}</li>
              ))}
            </ul>
          )}
          {plan.summary.scanned > plan.sendable.length && (
            <p className="text-xs opacity-70">
              {t('capture.files.skipped', { count: plan.summary.scanned - plan.sendable.length })}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              loading={status === 'importing'}
              disabled={plan.sendable.length === 0}
              onClick={() => void run()}
            >
              {t('capture.files.import')}
            </Button>
            {/* A folder is not a commitment: changing your mind is the same picker again. */}
            <Button variant="ghost" onClick={() => void pick()}>
              {t('capture.files.choose')}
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

      {watch !== null && removal === null && (
        <div className="mt-3">
          <Button
            variant="ghost"
            onClick={() =>
              setRemoval(watchRemovalCounts(mine.map(() => ({ edited: false }))))
            }
          >
            {t('a16.watch.action.remove')}
          </Button>
        </div>
      )}

      {watch !== null && removal !== null && (
        <Callout tone="danger">
          <p className="font-medium">{t('a16.watch.remove.question')}</p>
          <p className="mt-1 text-sm">{t('a16.watch.remove.kept', { count: removal.items })}</p>
          <p className="mt-1 text-sm">{t('a16.watch.remove.records', { count: removal.items })}</p>
          {mine.length > 0 && (
            // The names the watch imported, so the question is about something the person can see.
            // The counts above carry the total; this is the first few of them, not a second count.
            <ul className="mt-2 space-y-1 text-xs opacity-80">
              {mine.slice(0, 8).map((record) => (
                <li key={record.path}>{record.path.split('/').pop() ?? record.path}</li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setRemoval(null)}>
              {t('a16.watch.remove.keep')}
            </Button>
            <Button variant="danger" onClick={removeWatch}>
              {t('a16.watch.remove.remove')}
            </Button>
          </div>
        </Callout>
      )}

      <input
        ref={inputRef}
        type="file"
        multiple
        className="sr-only"
        // The folder picker for browsers without the File System Access API.
        {...{ webkitdirectory: '', directory: '' }}
        onChange={(e) => chooseFromInput(e.target.files)}
      />
    </Panel>
  )
}

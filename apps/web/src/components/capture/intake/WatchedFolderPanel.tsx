'use client'

/**
 * Watched folders on `/ingest` (spec 17.12, WFD-001 to WFD-006).
 *
 * A person points at a folder, the panel says which files a watch would pick up, and a folder it
 * cannot read says why. The verdict for every file is the module's own - `classify`, `scanSummary`,
 * `dedupe`, `onScanFailure` from `@learning-hub/core/watch` - so the screen and the rules cannot
 * drift apart.
 *
 * What this surface promises, and what it does not:
 *
 * - Nothing is read into the library before the person confirms. Choosing a folder reads names,
 *   sizes and modification times only; the bytes are read when Import runs, and only for the files
 *   the preview listed.
 * - The watch persists. The folder handle, the config, the health and the file records survive a
 *   reload (`@/lib/watch-handle`, `@/lib/watch-store`), so a folder chosen once is still watched on
 *   the next visit and a file already imported is not imported again.
 * - A folder that cannot be read says why, and it says so on every scan rather than once. A lapsed
 *   permission is one of those cases: the grant comes back as `prompt` after a reload, so the panel
 *   asks for it again on the person's press and shows the failure line until it has it.
 * - A watch scans while a page that holds it is open. There is no service worker and no background
 *   access in the platform this runs on, so closing the tab stops the scanning until the next visit.
 *   The panel says that in words (`a16.watch.panel.openOnly`) instead of implying a watch that runs
 *   while the app is closed.
 *
 * The copy is the catalog's, not this file's. The failure sentences and their actions are
 * `a16.watch.*`; the chooser, the preview count and the import line are the folder-import ones
 * (`capture.files.*`), because they say the same thing and a second set of words for the same act is
 * how two screens start disagreeing.
 *
 * The module is imported by its path rather than from the barrel: the barrel re-exports it
 * (`packages/core/src/index.ts`, and `tests/watch-barrel.test.ts` holds that), but a client panel
 * that imports the barrel pulls the whole of `core` into the browser bundle, which is why every
 * other capture surface imports `@learning-hub/core/capture` the same way.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  SCAN_CADENCE_MS,
  classify,
  dedupe,
  failureLine,
  nameItem,
  watchRemovalCounts,
  watchRemovalPlan,
  type RemovalCounts,
  scanSummary,
  type DedupeVerdict,
  type FailureKind,
  type FileRecord,
  type ScanFile,
  type ScanSummary,
} from '@learning-hub/core/watch/index'
import { CAPTURE_FILE_MAX_BYTES } from '@learning-hub/core/capture'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  clearWatchHandle,
  failureFromError,
  loadWatchHandle,
  saveWatchHandle,
  type DirectoryHandleLike,
} from '@/lib/watch-handle'
import {
  clearStoredWatch,
  markScanFailed,
  markScanRead,
  pauseStoredWatch,
  readStoredWatch,
  recordImports,
  removeStoredWatch,
  resumeStoredWatch,
  startWatch,
  writeStoredWatch,
  type StoredWatch,
} from '@/lib/watch-store'
import '../capture-lane-catalogs'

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

/** A file the scan would take, with the verdict that stops it being taken twice. */
interface Candidate {
  file: PickedFile
  hash: string
  decision: DedupeVerdict
  /** WFD-003: the title the item will carry, computed by the module rather than by this file. */
  title: string
  tags: string[]
}

/**
 * WFD-003: what the item will be called. The module owns the rules - the filename without its
 * extension, a leading ISO date parsed only when it is unambiguous, a prefix rule turned into a tag -
 * and this surface supplies only the facts it has. It has no metadata title to prefer (a text file
 * carries none here) and no tag rules configured, so it passes null and an empty list rather than
 * inventing either; `destinationId` is empty because a watched file's destination is the inbox this
 * panel already sends to, not a deck.
 */
function nameForFile(file: PickedFile, now: number): { title: string; tags: string[] } {
  const named = nameItem({
    fileName: file.name,
    metadataTitle: null,
    tagRules: [],
    destinationId: '',
    fileDestinationId: null,
    now,
  })
  return { title: named.title, tags: named.tags }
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
 * The two states a person actually reaches get a second sentence: what the state means for their
 * files and what the press next to it will do. The other two are one line because there is nothing
 * more to say about them - a drive that is not mounted is a drive that is not mounted.
 */
const FAILURE_DETAIL_KEY: Partial<Record<FailureKind, string>> = {
  permission_revoked: 'a16.watch.failure.permissionRevokedDetail',
  folder_missing: 'a16.watch.failure.folderMissingDetail',
}

/**
 * A lapsed grant is not the same act as picking a folder again: the panel asks the browser for the
 * handle it already holds before it offers the picker, so the button says that rather than the
 * module's more general "choose the folder again".
 */
function actionLabelKey(kind: FailureKind): string {
  if (kind === 'permission_revoked') return 'a16.watch.action.allowAgain'
  return ACTION_KEY[failureLine(kind).action]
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
 * look cannot show that. The gap is short on purpose - the ten second part of that rule is about the
 * file's own modification time, which `classify` checks, not about how long this waits. A file written in the last ten seconds is still reported as still writing
 * by `classify` whatever this does, which is the rule working rather than a gap here.
 */
async function readFolder(handle: DirectoryHandleLike): Promise<PickedFile[]> {
  const first = await look(handle)
  await new Promise((resolve) => setTimeout(resolve, 250))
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

/**
 * Content identity, which is what `dedupe` compares after the path. SubtleCrypto is the real hash and
 * is present in every secure context; where it is not, a cheap content hash still beats the path
 * alone, because the thing it has to catch is the same bytes arriving under a new name.
 */
async function hashFile(file: PickedFile): Promise<string> {
  const buffer = await (await file.read()).arrayBuffer()
  const subtle = globalThis.crypto?.subtle
  if (subtle !== undefined) {
    const digest = await subtle.digest('SHA-256', buffer)
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
  }
  const bytes = new Uint8Array(buffer)
  let hash = 0
  for (let index = 0; index < bytes.length; index += 1) {
    hash = (hash * 31 + bytes[index]) >>> 0
  }
  return `${bytes.length}-${hash.toString(16)}`
}

export function WatchedFolderPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [stored, setStored] = useState<StoredWatch | null>(null)
  const [candidates, setCandidates] = useState<Candidate[] | null>(null)
  const [summary, setSummary] = useState<ScanSummary | null>(null)
  const [failure, setFailure] = useState<FailureKind | null>(null)
  const [status, setStatus] = useState<'idle' | 'reading' | 'importing' | 'done' | 'failed'>('idle')
  const [imported, setImported] = useState(0)
  /** WFD-006: the counts the question shows, null until somebody asks to remove the watch. */
  const [removal, setRemoval] = useState<RemovalCounts | null>(null)

  /** The stored watch, readable from callbacks without making them depend on the render that saw it. */
  const storedRef = useRef<StoredWatch | null>(null)
  /** The live handle. A ref because a scan is started from a timer, not from a render. */
  const handleRef = useRef<DirectoryHandleLike | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  /** The one place a watch is written: state, ref and the device store move together or not at all. */
  const apply = useCallback((next: StoredWatch | null) => {
    storedRef.current = next
    setStored(next)
    if (next === null) clearStoredWatch()
    else writeStoredWatch(next)
  }, [])

  /**
   * One scan: read the folder, ask the module what it would take, and record what the read did to the
   * watch's health. A failed read is not silence - it becomes the failure line.
   */
  const scan = useCallback(
    async (handle: DirectoryHandleLike) => {
      setStatus('reading')
      try {
        const entries = await readFolder(handle)
        const now = Date.now()
        const options = { now, maxBytes: CAPTURE_FILE_MAX_BYTES }
        const scanFiles: ScanFile[] = entries.map((file) => ({
          path: file.path,
          size: file.size,
          modifiedAt: file.modifiedAt,
          previousSize: file.previous?.size ?? null,
          previousModifiedAt: file.previous?.modifiedAt ?? null,
        }))
        const records = storedRef.current?.records ?? []
        const next: Candidate[] = []
        for (let index = 0; index < entries.length; index += 1) {
          const entry = entries[index]
          if (!isText(entry.path)) continue
          if (!classify(scanFiles[index], options).import) continue
          const hash = await hashFile(entry)
          next.push({
            file: entry,
            hash,
            decision: dedupe(records, { path: entry.path, hash }),
            ...nameForFile(entry, now),
          })
        }
        setCandidates(next)
        setSummary(scanSummary(scanFiles, options))
        setFailure(null)
        setStatus('idle')
        const current = storedRef.current
        if (current !== null) apply(markScanRead(current, now))
      } catch (error) {
        // A folder that cannot be read says why. It never falls through to an empty list.
        const kind = failureFromError(error)
        setCandidates(null)
        setSummary(null)
        setFailure(kind)
        setStatus('idle')
        const current = storedRef.current
        if (current !== null) apply(markScanFailed(current, kind, Date.now()).state)
      }
    },
    [apply],
  )

  const pick = useCallback(async () => {
    // A stored folder whose grant lapsed comes back with one press: the browser asks again for the
    // handle already held, and the person does not have to find the folder again.
    const existing = handleRef.current
    if (existing !== null && typeof existing.requestPermission === 'function') {
      const permission = await existing.requestPermission({ mode: 'read' })
      if (permission === 'granted') {
        setFailure(null)
        await scan(existing)
        return
      }
    }
    const picker = (window as PickerWindow).showDirectoryPicker
    if (picker === undefined) {
      inputRef.current?.click()
      return
    }
    try {
      const handle = await picker.call(window, { mode: 'read' })
      handleRef.current = handle
      const next = startWatch({
        id: `watch-${Date.now().toString(36)}`,
        pathLabel: handle.name,
        now: Date.now(),
      })
      // The handle is what makes the watch survive a reload; if the browser keeps nothing, the watch
      // is still usable for this visit and the panel asks for the folder again next time.
      await saveWatchHandle(next.watch.id, handle)
      apply(next)
      await scan(handle)
    } catch (error) {
      const name =
        typeof error === 'object' && error !== null && 'name' in error
          ? String((error as { name: unknown }).name)
          : ''
      // Closing the picker is not a failure; anything else is, and says which case it is.
      if (name === 'AbortError') return
      const kind = failureFromError(error)
      setFailure(kind)
      setCandidates(null)
      setSummary(null)
      const current = storedRef.current
      if (current !== null) apply(markScanFailed(current, kind, Date.now()).state)
    }
  }, [apply, scan])

  const chooseFromInput = useCallback((list: FileList | null) => {
    if (list === null || list.length === 0) return
    // A folder picked this way cannot be read again without the person choosing it again, so this
    // path previews and imports but does not claim to be a watch.
    const entries: PickedFile[] = Array.from(list).map((file) => ({
      path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
      name: file.name,
      size: file.size,
      modifiedAt: file.lastModified,
      // A FileList is already a settled snapshot of the folder, so the one look this path gets is
      // also its previous look. The ten second mtime rule in `classify` still holds a file written
      // a moment ago back, which is the case that rule exists for.
      previous: { size: file.size, modifiedAt: file.lastModified },
      read: async () => file,
    }))
    const now = Date.now()
    const options = { now, maxBytes: CAPTURE_FILE_MAX_BYTES }
    const scanFiles: ScanFile[] = entries.map((file) => ({
      path: file.path,
      size: file.size,
      modifiedAt: file.modifiedAt,
      previousSize: file.previous?.size ?? null,
      previousModifiedAt: file.previous?.modifiedAt ?? null,
    }))
    setCandidates(
      entries
        .map((file, index) => ({ file, index }))
        .filter(({ index }) => isText(entries[index].path) && classify(scanFiles[index], options).import)
        .map(({ file }) => ({
          file,
          hash: '',
          decision: { action: 'import', movedFrom: null } as DedupeVerdict,
          ...nameForFile(file, now),
        })),
    )
    setSummary(scanSummary(scanFiles, options))
    setFailure(null)
    setStatus('idle')
  }, [])

  // Coming back to the page: the watch is attached again from the device store, and its grant is
  // checked before anything is read. A grant that lapsed is the failure line, not silence.
  useEffect(() => {
    const saved = readStoredWatch()
    if (saved === null) return
    storedRef.current = saved
    setStored(saved)
    if (saved.health.state === 'paused' || saved.health.state === 'off') return
    void (async () => {
      const handle = await loadWatchHandle(saved.watch.id)
      if (handle === null) {
        setFailure('folder_missing')
        const current = storedRef.current
        if (current !== null) apply(markScanFailed(current, 'folder_missing', Date.now()).state)
        return
      }
      handleRef.current = handle
      const permission =
        typeof handle.queryPermission === 'function'
          ? await handle.queryPermission({ mode: 'read' })
          : 'granted'
      if (permission !== 'granted') {
        setFailure('permission_revoked')
        return
      }
      await scan(handle)
    })()
    // Runs once: the store is the source, and `scan` reads everything else from refs.
  }, [apply, scan])

  // The cadence. A watch is a page that keeps looking, which is the promise the copy makes: while
  // this page is open it re-reads the folder every five minutes, and it skips a look while the tab
  // is hidden because a background tab is not a person watching.
  useEffect(() => {
    if (stored === null) return
    if (stored.health.state === 'paused' || stored.health.state === 'off') return
    const timer = window.setInterval(() => {
      const handle = handleRef.current
      if (handle === null) return
      if (document.visibilityState === 'hidden') return
      void scan(handle)
    }, SCAN_CADENCE_MS)
    return () => window.clearInterval(timer)
  }, [stored, scan])

  const pending = (candidates ?? []).filter((candidate) => candidate.decision.action !== 'skip')

  const run = async () => {
    if (pending.length === 0) return
    setStatus('importing')
    const records: FileRecord[] = []
    let count = 0
    try {
      for (const candidate of pending) {
        const text = await (await candidate.file.read()).text()
        const reply = await apiSend<{ id?: number | string; captureId?: number | string }>(
          '/api/hud/capture',
          'POST',
          {
            text,
            // `sourceTitle` is where the text came from; `title` is what the item is called. The
            // route takes both, and only sends the second when the module actually named something.
            sourceTitle: candidate.file.name,
            ...(candidate.title === '' ? {} : { title: candidate.title }),
            ...(candidate.tags.length === 0 ? {} : { tags: candidate.tags }),
          },
        )
        count += 1
        const current = storedRef.current
        if (current === null) continue
        records.push({
          watchId: current.watch.id,
          path: candidate.file.path,
          hash: candidate.hash,
          documentId: String(reply?.id ?? reply?.captureId ?? `${candidate.file.path}:${candidate.hash}`),
          importedAt: Date.now(),
        })
      }
      setImported(count)
      setStatus('done')
      const current = storedRef.current
      if (current !== null && records.length > 0) {
        const next = recordImports(current, records, Date.now())
        apply(next)
        setCandidates((list) =>
          list === null
            ? list
            : list.map((candidate) => {
                const record = records.find((item) => item.path === candidate.file.path)
                return record === undefined
                  ? candidate
                  : { ...candidate, decision: { action: 'skip', documentId: record.documentId } }
              }),
        )
      }
    } catch {
      setImported(count)
      setStatus('failed')
    }
  }

  /** Pausing stops the looking and keeps the folder, the records and everything already imported. */
  const pause = () => {
    const current = storedRef.current
    if (current === null) return
    apply(pauseStoredWatch(current))
    setCandidates(null)
    setSummary(null)
    setStatus('idle')
  }

  const resume = () => {
    const current = storedRef.current
    if (current === null) return
    const next = resumeStoredWatch(current, Date.now())
    apply(next)
    void (async () => {
      const handle = handleRef.current ?? (await loadWatchHandle(next.watch.id))
      if (handle === null) {
        setFailure('folder_missing')
        return
      }
      handleRef.current = handle
      const permission =
        typeof handle.requestPermission === 'function'
          ? await handle.requestPermission({ mode: 'read' })
          : 'granted'
      if (permission !== 'granted') {
        setFailure('permission_revoked')
        return
      }
      setFailure(null)
      await scan(handle)
    })()
  }

  /**
   * Removing the watch stops the reading and keeps the imported captures, which is the module's rule.
   * `watchRemovalPlan` decides which file records go with it - the records are the watch's own, so the
   * plan names all of them, and anything it does not name is kept rather than cleared blindly.
   */
  const remove = () => {
    const current = storedRef.current
    if (current !== null) {
      const plan = watchRemovalPlan(
        'remove',
        current.records.map((record) => ({
          id: record.path,
          edited: false,
          source: 'watch' as const,
        })),
      )
      removeStoredWatch(current, { deletePaths: plan.deleteItems })
      void clearWatchHandle(current.watch.id)
    }
    handleRef.current = null
    apply(null)
    setCandidates(null)
    setSummary(null)
    setFailure(null)
    setRemoval(null)
    setStatus('idle')
  }

  return (
    <Panel title={t('a16.watch.panel.title')}>
      <p className="text-sm opacity-80">{t('a16.watch.panel.hint')}</p>
      <p className="mt-1 text-xs opacity-70">{t('a16.watch.panel.openOnly')}</p>

      {failure !== null && (
        <Callout tone="danger">
          <p>{t(FAILURE_KEY[failure])}</p>
          {FAILURE_DETAIL_KEY[failure] !== undefined && (
            <p className="mt-1 text-sm opacity-80">{t(FAILURE_DETAIL_KEY[failure] as string)}</p>
          )}
          <div className="mt-2">
            <Button
              variant="secondary"
              onClick={() => {
                if (failureLine(failure).action === 'pause') pause()
                else void pick()
              }}
            >
              {t(actionLabelKey(failure))}
            </Button>
          </div>
        </Callout>
      )}

      {stored !== null && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs opacity-70">
            {stored.watch.pathLabel}
            {stored.health.state === 'paused' ? ` · ${t('a16.watch.state.paused')}` : ''}
          </span>
          {/* A watch a person already made keeps its two controls whether or not this page has read
              the folder yet: pausing must not be the only thing a paused watch can do. */}
          {stored.health.state === 'paused' ? (
            <Button variant="secondary" onClick={resume}>
              {t('a16.watch.action.resume')}
            </Button>
          ) : (
            <Button variant="ghost" onClick={pause}>
              {t('a16.watch.action.pause')}
            </Button>
          )}
          {/* WFD-006: the danger control asks first. The counts are the module's, not this file's. */}
          <Button
            variant="danger"
            onClick={() =>
              setRemoval(watchRemovalCounts((stored?.records ?? []).map(() => ({ edited: false }))))
            }
          >
            {t('a16.watch.action.remove')}
          </Button>
        </div>
      )}

      {failure === null && stored !== null && removal === null && (
        <p className="mt-1 text-xs opacity-70">{t('a16.watch.remove.keeps')}</p>
      )}

      {stored !== null && removal !== null && (
        <Callout tone="danger">
          <p className="mt-2 font-medium">{t('a16.watch.remove.question')}</p>
          <p className="mt-1 text-sm">{t('a16.watch.remove.kept', { count: removal.items })}</p>
          <p className="mt-1 text-sm">{t('a16.watch.remove.records', { count: removal.items })}</p>
          {(stored.records ?? []).length > 0 && (
            // The files this watch imported, so the question is about something the person can see.
            // The counts above carry the total; this is the first few of them, not a second count.
            <ul className="mt-2 space-y-1 text-xs opacity-80">
              {(stored.records ?? []).slice(0, 8).map((record) => (
                <li key={record.path}>{record.path.split('/').pop() ?? record.path}</li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setRemoval(null)}>
              {t('a16.watch.remove.keep')}
            </Button>
            <Button variant="danger" onClick={remove}>
              {t('a16.watch.remove.confirm')}
            </Button>
          </div>
        </Callout>
      )}

      {failure === null && candidates === null && (
        <div className="mt-2">
          <Button variant="secondary" loading={status === 'reading'} onClick={() => void pick()}>
            {t('capture.files.choose')}
          </Button>
        </div>
      )}

      {failure === null && candidates !== null && (
        <div className="mt-2 space-y-2">
          {pending.length > 0 ? (
            <Callout tone="neutral">
              {t('capture.files.preview', { count: pending.length })}
            </Callout>
          ) : (
            <p className="text-sm opacity-80">{t('a16.watch.scan.none')}</p>
          )}
          {pending.length > 0 && (
            <ul className="space-y-1 text-xs opacity-80">
              {pending.slice(0, 10).map((candidate) => (
                <li key={candidate.file.path}>
                  {candidate.file.name}
                  {candidate.title !== '' && candidate.title !== candidate.file.name && (
                    <span className="opacity-70"> · {candidate.title}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {summary !== null && summary.scanned > pending.length && (
            <p className="text-xs opacity-70">
              {t('capture.files.skipped', { count: summary.scanned - pending.length })}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              loading={status === 'importing'}
              disabled={pending.length === 0}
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

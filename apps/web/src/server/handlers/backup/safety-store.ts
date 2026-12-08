/**
 * Pre-restore snapshot files. The rules (names, retention, the size cap) live in
 * `core/backup-safety`; this file only touches the disk and the database.
 *
 * On the server, snapshots sit next to the database in `restore-safety/`, mode 0600, written to a
 * temporary name and renamed so a crash never leaves a half file under a real id. In the native
 * webview (the hub worker) there is no `node:fs`, so the same files live in the origin's private
 * file system (OPFS) in a `restore-safety` directory of their own: plain OPFS file I/O, outside the
 * database being restored, and separate from the sqlite `opfs-sahpool` directory, so it never touches
 * that pool's locked handles. Which one runs is decided by whether `navigator.storage.getDirectory`
 * exists. They are the same data as the database, and `backupAll` already leaves device-local
 * secrets out.
 *
 * Every function is async so both stores share one shape.
 */
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import {
  canSnapshot,
  isSnapshotId,
  listSnapshots,
  pruneList,
  snapshotId,
  type SafetyReason,
  type SafetySnapshot,
} from '@learning-hub/core/backup-safety/index'
import { backupAll } from '@learning-hub/db/backup'
import { resolveDbPath } from '@learning-hub/db/client'

export function safetyDir(): string {
  return join(dirname(resolveDbPath()), 'restore-safety')
}

type FileInfo = { name: string; bytes: number }

/** The few file operations the store needs. Each one throws when it cannot do its job. */
interface SafetyFiles {
  list(): Promise<FileInfo[]>
  /** Create the directory if needed and leave `name` holding exactly `body`, or throw. */
  write(name: string, body: string): Promise<void>
  read(name: string): Promise<string>
  remove(name: string): Promise<void>
}

const nodeFiles: SafetyFiles = {
  async list() {
    const dir = safetyDir()
    return readdirSync(dir).flatMap((name) => {
      try {
        return [{ name, bytes: statSync(join(dir, name)).size }]
      } catch {
        return []
      }
    })
  },
  async write(name, body) {
    const dir = safetyDir()
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    const tmp = join(dir, `${name}.tmp`)
    writeFileSync(tmp, body, { mode: 0o600 })
    renameSync(tmp, join(dir, name))
  },
  async read(name) {
    return readFileSync(join(safetyDir(), name), 'utf8')
  },
  async remove(name) {
    unlinkSync(join(safetyDir(), name))
  },
}

/** The minimal OPFS surface used here, typed locally so no DOM lib is needed in the server tree. */
type OpfsSyncHandle = {
  write(data: Uint8Array, opts?: { at: number }): number
  truncate(size: number): void
  getSize(): number
  read(buffer: Uint8Array, opts?: { at: number }): number
  flush(): void
  close(): void
}
type OpfsFile = { size: number }
type OpfsFileHandle = {
  createSyncAccessHandle(): Promise<OpfsSyncHandle>
  getFile(): Promise<OpfsFile>
}
type OpfsDir = {
  getFileHandle(name: string, opts?: { create: boolean }): Promise<OpfsFileHandle>
  getDirectoryHandle(name: string, opts?: { create: boolean }): Promise<OpfsDir>
  removeEntry(name: string): Promise<void>
  entries(): AsyncIterable<[string, { kind: 'file' | 'directory' }]>
}

function opfsRoot(): (() => Promise<OpfsDir>) | null {
  const storage = (globalThis as { navigator?: { storage?: { getDirectory?: unknown } } }).navigator
    ?.storage
  return typeof storage?.getDirectory === 'function'
    ? () => (storage.getDirectory as () => Promise<OpfsDir>).call(storage)
    : null
}

/**
 * Files in OPFS. A sync access handle is used rather than createWritable because it works in every
 * webview engine (WebKit has no createWritable), and the hub worker is a worker, where it is allowed.
 * OPFS has no portable rename, so a snapshot is written straight to its own id; `write` removes the
 * file again if the write fails, so a file left behind that will not parse is damage rather than a
 * half write, and `readSafety` reports it as damage instead of calling it gone.
 */
function opfsFiles(root: () => Promise<OpfsDir>): SafetyFiles {
  const dir = async (create: boolean) =>
    (await root()).getDirectoryHandle('restore-safety', { create })
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  return {
    async list() {
      const d = await dir(false)
      const out: FileInfo[] = []
      for await (const [name, entry] of d.entries()) {
        if (entry.kind !== 'file') continue
        out.push({ name, bytes: (await (await d.getFileHandle(name)).getFile()).size })
      }
      return out
    },
    async write(name, body) {
      const d = await dir(true)
      const handle = await (await d.getFileHandle(name, { create: true })).createSyncAccessHandle()
      try {
        const data = encoder.encode(body)
        handle.truncate(0)
        if (handle.write(data, { at: 0 }) !== data.byteLength) throw new Error('short write')
        handle.flush()
      } catch (err) {
        handle.close()
        await d.removeEntry(name).catch(() => undefined)
        throw err
      }
      handle.close()
    },
    async read(name) {
      const d = await dir(false)
      const handle = await (await d.getFileHandle(name)).createSyncAccessHandle()
      try {
        const buf = new Uint8Array(handle.getSize())
        handle.read(buf, { at: 0 })
        return decoder.decode(buf)
      } finally {
        handle.close()
      }
    },
    async remove(name) {
      await (await dir(false)).removeEntry(name)
    },
  }
}

function store(): SafetyFiles {
  const root = opfsRoot()
  return root ? opfsFiles(root) : nodeFiles
}

async function files(fs: SafetyFiles): Promise<FileInfo[]> {
  try {
    return await fs.list()
  } catch {
    return []
  }
}

export async function listSafety(): Promise<SafetySnapshot[]> {
  return listSnapshots(await files(store()))
}

export class SafetyRefusal extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SafetyRefusal'
  }
}

/** Write a snapshot of the current data. Throws SafetyRefusal when it cannot, before any restore. */
export async function takeSafety(
  reason: SafetyReason,
  now: Date = new Date(),
): Promise<SafetySnapshot> {
  const fs = store()
  let body: string
  try {
    body = JSON.stringify(backupAll(undefined, { includePrivate: true }))
  } catch {
    throw new SafetyRefusal('could not read the current data to keep a safety copy')
  }
  const bytes = new TextEncoder().encode(body).byteLength
  const present = await files(fs)
  const fit = canSnapshot(present, bytes)
  if (!fit.ok) throw new SafetyRefusal('the safety copies already use too much disk space')
  try {
    const id = snapshotId(reason, now)
    await fs.write(id, body)
    for (const old of pruneList(present.filter((f) => f.name !== id))) {
      try {
        await fs.remove(old)
      } catch {
        /* an old copy that will not delete is not worth failing the restore */
      }
    }
    return listSnapshots(await fs.list()).find((s) => s.id === id)!
  } catch {
    throw new SafetyRefusal('could not write a safety copy; nothing was changed')
  }
}

/** The parsed envelope of a snapshot, or null when the id is not ours or the file is gone. */
export async function readSafety(id: unknown): Promise<unknown | null> {
  if (!isSnapshotId(id)) return null
  let text: string
  try {
    text = await store().read(id)
  } catch (err) {
    // ENOENT from node:fs and NotFoundError from OPFS getFileHandle are the two ways a store says
    // "no such file"; that is the only error that means gone. EACCES, EPERM, EIO and the rest mean
    // the file is there and could not be read, which is damage, not absence.
    const code = (err as { code?: string }).code
    const name = (err as { name?: string }).name
    if (code === 'ENOENT' || name === 'NotFoundError') return null
    throw new SafetyRefusal('that safety copy could not be opened')
  }
  try {
    return JSON.parse(text)
  } catch {
    // Present but unparseable is damage, not absence. Answering "that safety copy is gone" would
    // tell a user their undo never existed while the file sits there unreadable.
    throw new SafetyRefusal('that safety copy is damaged and cannot be restored')
  }
}

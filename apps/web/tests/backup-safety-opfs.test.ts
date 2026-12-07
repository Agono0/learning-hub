import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The webview store: the same safety-store module, with navigator.storage.getDirectory present and a
// small in-memory OPFS behind it. backupAll is stubbed so the test is about the store, not the database.
//
// Two leaves, not the package index (#4814): the store imports `backupAll` from `@learning-hub/db/backup`
// and `resolveDbPath` from `@learning-hub/db/client`, so a mock of the index intercepted neither. The
// second mock is not a copy of the first - `resolveDbPath` is declared in `packages/db/src/paths.ts` but
// the store imports it through `client`, so mocking `paths` would leave `safetyDir()` resolving a real
// path and this suite touching the database driver it exists to avoid. Each literal names only the one
// export the store takes from that module, and it takes nothing else from either.
vi.mock('@learning-hub/db/backup', () => ({
  backupAll: () => ({ tables: { decks: [{ id: 1, name: 'x' }] } }),
}))
vi.mock('@learning-hub/db/client', () => ({
  resolveDbPath: () => '/nowhere/that/exists/test.db',
}))

class FakeFile {
  data = new Uint8Array(0)
  failWrite = false
  async getFile() {
    return { size: this.data.byteLength }
  }
  async createSyncAccessHandle() {
    // The handle's methods are arrow functions, so `this` is already the FakeFile instance inside
    // them; aliasing it to a local would only rename the same object.
    return {
      truncate: (n: number) => {
        this.data = this.data.slice(0, n)
      },
      write: (d: Uint8Array) => {
        if (this.failWrite) return 0
        this.data = d.slice()
        return d.byteLength
      },
      flush: () => undefined,
      getSize: () => this.data.byteLength,
      read: (buf: Uint8Array) => {
        buf.set(this.data)
        return this.data.byteLength
      },
      close: () => undefined,
    }
  }
}
class FakeDir {
  files = new Map<string, FakeFile>()
  dirs = new Map<string, FakeDir>()
  async getDirectoryHandle(name: string, opts?: { create: boolean }) {
    let d = this.dirs.get(name)
    if (!d) {
      if (!opts?.create) throw new Error('NotFoundError')
      d = new FakeDir()
      this.dirs.set(name, d)
    }
    return d
  }
  async getFileHandle(name: string, opts?: { create: boolean }) {
    let f = this.files.get(name)
    if (!f) {
      if (!opts?.create) throw new Error('NotFoundError')
      f = new FakeFile()
      this.files.set(name, f)
    }
    return f
  }
  async removeEntry(name: string) {
    if (!this.files.delete(name)) throw new Error('NotFoundError')
  }
  async *entries() {
    for (const name of this.files.keys()) yield [name, { kind: 'file' as const }] as const
  }
}

let root: FakeDir
beforeEach(() => {
  root = new FakeDir()
  vi.stubGlobal('navigator', { storage: { getDirectory: async () => root } })
})
afterEach(() => vi.unstubAllGlobals())

describe('safety copies in the webview (OPFS)', () => {
  it('takes, lists and reads a copy without node:fs', async () => {
    const store = await import('../src/server/handlers/backup/safety-store')
    expect(await store.listSafety()).toEqual([])
    const snap = await store.takeSafety('replace', new Date('2026-12-05T00:00:00.000Z'))
    expect(snap.reason).toBe('replace')
    expect((await store.listSafety()).map((s) => s.id)).toEqual([snap.id])
    expect(await store.readSafety(snap.id)).toEqual({ tables: { decks: [{ id: 1, name: 'x' }] } })
  })

  it('answers null for an id that is not ours or a copy that is gone', async () => {
    const store = await import('../src/server/handlers/backup/safety-store')
    expect(await store.readSafety('../../db')).toBeNull()
    expect(await store.readSafety('pre-replace-20260101T000000000Z.json')).toBeNull()
  })

  it('refuses, and leaves no half file, when the write fails', async () => {
    const store = await import('../src/server/handlers/backup/safety-store')
    const dir = await root.getDirectoryHandle('restore-safety', { create: true })
    const orig = dir.getFileHandle.bind(dir)
    dir.getFileHandle = async (name: string, opts?: { create: boolean }) => {
      const f = (await orig(name, opts)) as FakeFile
      f.failWrite = true
      return f
    }
    await expect(store.takeSafety('replace')).rejects.toBeInstanceOf(store.SafetyRefusal)
    expect(dir.files.size).toBe(0)
  })
})

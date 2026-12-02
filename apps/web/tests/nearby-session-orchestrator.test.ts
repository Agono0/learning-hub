/**
 * The local sync session runner over a real socket (spec 26-local-sync LSYN-006, LSYN-017).
 *
 * Two instances on one machine: a real `node:http` listener on 127.0.0.1 bound through the LAN
 * bridge, a real manifest exchange, real chunk transfer with checksum verification, and a real
 * merge into two separate SQLite databases. Nothing here is stubbed between the two sides; the
 * only seam is the socket address.
 *
 * The counts the session reports are compared against rows the databases actually gained, so a
 * session that claims success without moving data fails this test.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import type { LanBridge } from '../src/server/nearby/lan-bridge'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const workDir = mkdtempSync(join(tmpdir(), 'lh-orchestrator-'))
process.env.LEARNING_HUB_DB = join(workDir, 'app.db')

type DbModule = typeof import('@learning-hub/db')
type CoreModule = typeof import('@learning-hub/core')
type BridgeModule = typeof import('../src/server/nearby/lan-bridge')
type RunnerModule = typeof import('../src/server/nearby/session-runner')

let db: DbModule
let core: CoreModule
let bridgeMod: BridgeModule
let runner: RunnerModule

beforeAll(async () => {
  db = await import('@learning-hub/db')
  core = await import('@learning-hub/core')
  bridgeMod = await import('../src/server/nearby/lan-bridge')
  runner = await import('../src/server/nearby/session-runner')
})

afterAll(() => {
  delete process.env.LEARNING_HUB_DB
})

async function freshDb(name: string): Promise<import('@learning-hub/db').RawSqliteHandle> {
  const opened = await db.initDb({ path: join(workDir, `${name}.db`) })
  return opened.$client
}

function seedNote(client: import('@learning-hub/db').RawSqliteHandle, title: string): void {
  const now = new Date().toISOString()
  client
    .prepare(
      'INSERT INTO notes (title, content, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(title, `body of ${title}`, 'inbox', now, now)
}

function noteTitles(client: import('@learning-hub/db').RawSqliteHandle): string[] {
  const rows = client.prepare('SELECT title FROM notes ORDER BY title').all() as {
    title: string
  }[]
  return rows.map((row) => row.title)
}

/** Every row in every user table, so a merge's claim can be checked against the databases. */
function totalRows(client: import('@learning-hub/db').RawSqliteHandle): number {
  const tables = client
    .prepare(
      // The merge log writes its own rows into the database it merges into, so counting them here
      // would measure the log rather than what the merge carried across.
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'fts_%' AND name NOT IN ('sync_merge_reports','sync_merge_conflicts')",
    )
    .all() as { name: string }[]
  let total = 0
  for (const { name } of tables) {
    const row = client.prepare(`SELECT count(*) AS n FROM "${name}"`).get() as { n: number }
    total += row.n
  }
  return total
}

function recordsIntoSink(): {
  entries: import('@learning-hub/core').SyncSessionRecord[]
  recorder: import('@learning-hub/core').SessionRecorder
} {
  const entries: import('@learning-hub/core').SyncSessionRecord[] = []
  return { entries, recorder: { record: (entry) => entries.push(entry) } }
}

interface HostHarness {
  port: number
  server: import('@learning-hub/core').LanSessionServer
  bridge: LanBridge
  close(): Promise<void>
}

/** A real listener on 127.0.0.1 serving the given handlers under one session proof. */
async function startListener(
  sessionId: string,
  token: string,
  handlers: import('@learning-hub/core').LanSessionHandlers,
): Promise<HostHarness> {
  const held: { server?: import('@learning-hub/core').LanSessionServer } = {}
  const bridge = bridgeMod.createLanBridge((connection) =>
    held.server!.handleConnection(connection),
  )
  const port = await bridge.listen()
  const server = new core.LanSessionServer({
    sessionId,
    sessionToken: token,
    handlers,
    binder: bridge.binder,
  })
  held.server = server
  server.start()
  return {
    port,
    server,
    bridge,
    async close() {
      server.stop()
      await bridge.close()
    },
  }
}

const TOKEN = 'session-token-4f0c9a71b2e84d56'

describe('local sync session over loopback', () => {
  it('carries the host rows to the guest and reports the counts the merge produced', async () => {
    const hostDb = await freshDb('host-a')
    seedNote(hostDb, 'Loopback note')
    const guestDb = await freshDb('guest-a')

    const hostSink = recordsIntoSink()
    const guestSink = recordsIntoSink()
    const sessionId = 'sess-loopback-a'
    const hostSession = new core.SyncSession({
      id: sessionId,
      peerId: 'peer-host-a',
      transport: 'lan',
      role: 'host',
      recorder: hostSink.recorder,
    })
    const guestSession = new core.SyncSession({
      id: sessionId,
      peerId: 'peer-guest-a',
      transport: 'lan',
      role: 'guest',
      recorder: guestSink.recorder,
    })
    const states: string[] = []
    guestSession.onEvent((event) => {
      if (event.type === 'state_change') states.push(event.state)
    })

    const host = runner.createHostSession({
      session: hostSession,
      changeSet: db.backupAll(hostDb),
      executor: db.createMergeBackupExecutor(hostDb),
    })
    const listener = await startListener(sessionId, TOKEN, host.handlers)
    const rowsBefore = totalRows(guestDb)

    try {
      const result = await runner.runGuestSession({
        session: guestSession,
        endpoint: { host: '127.0.0.1', port: listener.port, sessionId, token: TOKEN },
        executor: db.createMergeBackupExecutor(guestDb),
      })

      expect(result.error).toBeUndefined()
      expect(result.ok).toBe(true)
      expect(noteTitles(guestDb)).toEqual(['Loopback note'])
      // The reported insert count is the number of rows the guest database actually gained.
      expect(result.counts.inserted).toBe(totalRows(guestDb) - rowsBefore)
      expect(result.counts.inserted).toBeGreaterThan(0)
      expect(result.bytesIn).toBeGreaterThan(0)
      expect(result.lastAckedChunk).toBeGreaterThanOrEqual(0)

      expect(states).toEqual(['connected', 'exchanging', 'merging', 'done'])
      expect(guestSession.snapshot().state).toBe('done')
      expect(guestSink.entries).toHaveLength(1)
      expect(guestSink.entries[0]).toMatchObject({ state: 'done', role: 'guest', transport: 'lan' })
      // Receive-only run: the host was never acknowledged, so it is still mid-exchange.
      expect(hostSession.snapshot().state).toBe('exchanging')
      expect(listener.server.activeConnections).toBe(0)
    } finally {
      await listener.close()
    }
  })

  it('offers the guest rows back so the host merges them too', async () => {
    const hostDb = await freshDb('host-b')
    seedNote(hostDb, 'Host note')
    const guestDb = await freshDb('guest-b')
    seedNote(guestDb, 'Guest note')

    const sessionId = 'sess-loopback-b'
    const hostSink = recordsIntoSink()
    const guestSink = recordsIntoSink()
    const hostSession = new core.SyncSession({
      id: sessionId,
      peerId: 'peer-host-b',
      transport: 'lan',
      role: 'host',
      recorder: hostSink.recorder,
    })
    const guestSession = new core.SyncSession({
      id: sessionId,
      peerId: 'peer-guest-b',
      transport: 'lan',
      role: 'guest',
      recorder: guestSink.recorder,
    })

    const guestChangeSet = db.backupAll(guestDb)
    const host = runner.createHostSession({
      session: hostSession,
      changeSet: db.backupAll(hostDb),
      executor: db.createMergeBackupExecutor(hostDb),
    })
    const listener = await startListener(sessionId, TOKEN, host.handlers)

    try {
      const result = await runner.runGuestSession({
        session: guestSession,
        endpoint: { host: '127.0.0.1', port: listener.port, sessionId, token: TOKEN },
        executor: db.createMergeBackupExecutor(guestDb),
        localChangeSet: guestChangeSet,
      })
      expect(result.ok).toBe(true)
      expect(result.bytesOut).toBeGreaterThan(0)
      expect(noteTitles(guestDb)).toEqual(['Guest note', 'Host note'])

      const hostResult = await host.finished
      expect(hostResult.ok).toBe(true)
      expect(hostResult.counts.inserted).toBeGreaterThan(0)
      expect(noteTitles(hostDb)).toEqual(['Guest note', 'Host note'])
      expect(host.pushedChunks).toBeGreaterThan(0)
      expect(hostSession.snapshot().state).toBe('done')
      expect(hostSink.entries[0]).toMatchObject({ state: 'done', role: 'host' })
    } finally {
      await listener.close()
    }
  })

  it('refuses a session whose proof does not match and writes nothing', async () => {
    const hostDb = await freshDb('host-c')
    seedNote(hostDb, 'Guarded note')
    const guestDb = await freshDb('guest-c')

    const sessionId = 'sess-loopback-c'
    const hostSession = new core.SyncSession({
      id: sessionId,
      peerId: 'peer-host-c',
      transport: 'lan',
      role: 'host',
      recorder: recordsIntoSink().recorder,
    })
    const guestSink = recordsIntoSink()
    const guestSession = new core.SyncSession({
      id: sessionId,
      peerId: 'peer-guest-c',
      transport: 'lan',
      role: 'guest',
      recorder: guestSink.recorder,
    })

    const host = runner.createHostSession({
      session: hostSession,
      changeSet: db.backupAll(hostDb),
      executor: db.createMergeBackupExecutor(hostDb),
    })
    const listener = await startListener(sessionId, TOKEN, host.handlers)
    const rowsBefore = totalRows(guestDb)

    try {
      const result = await runner.runGuestSession({
        session: guestSession,
        endpoint: {
          host: '127.0.0.1',
          port: listener.port,
          sessionId,
          token: 'wrong-token-0000000000000000',
        },
        executor: db.createMergeBackupExecutor(guestDb),
      })
      expect(result.ok).toBe(false)
      expect(result.error?.stage).toBe('transfer')
      expect(totalRows(guestDb)).toBe(rowsBefore)
      expect(guestSession.snapshot().state).toBe('failed')
      expect(guestSink.entries[0]?.state).toBe('failed')
    } finally {
      await listener.close()
    }
  })

  it('stops a transfer whose chunk does not match the manifest checksum', async () => {
    const hostDb = await freshDb('host-d')
    seedNote(hostDb, 'Tampered note')
    const guestDb = await freshDb('guest-d')

    const sessionId = 'sess-loopback-d'
    const built = await core.buildSessionManifest(sessionId, [
      runner.encodeChangeSet(db.backupAll(hostDb)),
    ])
    const handlers: import('@learning-hub/core').LanSessionHandlers = {
      manifest: () => ({
        status: 200,
        headers: { 'content-type': 'application/json' },
        body: new TextEncoder().encode(JSON.stringify(built.manifest)),
      }),
      fetchChunk: (chunkId) => {
        const payload = built.payloads[Number.parseInt(chunkId, 10)] as Uint8Array
        const tampered = new Uint8Array(payload)
        tampered[0] = (tampered[0] as number) ^ 0xff
        return { status: 200, body: tampered }
      },
      pushChunk: () => ({ status: 200, body: new Uint8Array(0) }),
      ack: () => ({ status: 200, body: new Uint8Array(0) }),
    }
    const guestSink = recordsIntoSink()
    const guestSession = new core.SyncSession({
      id: sessionId,
      peerId: 'peer-guest-d',
      transport: 'lan',
      role: 'guest',
      recorder: guestSink.recorder,
    })
    const listener = await startListener(sessionId, TOKEN, handlers)
    const rowsBefore = totalRows(guestDb)

    try {
      const result = await runner.runGuestSession({
        session: guestSession,
        endpoint: { host: '127.0.0.1', port: listener.port, sessionId, token: TOKEN },
        executor: db.createMergeBackupExecutor(guestDb),
      })
      expect(result.ok).toBe(false)
      expect(result.error?.code).toBe('checksum-mismatch')
      expect(result.error?.stage).toBe('transfer')
      expect(totalRows(guestDb)).toBe(rowsBefore)
      expect(guestSession.snapshot().state).toBe('failed')
    } finally {
      await listener.close()
    }
  })

  it('surfaces a same-window prose conflict and resolves other fields silently', async () => {
    const hostDb = await freshDb('host-e')
    const guestDb = await freshDb('guest-e')
    const stamp = '2026-12-01T10:00:00.000Z'
    const later = '2026-12-01T10:01:00.000Z'
    const insert = (c: import('@learning-hub/db').RawSqliteHandle, content: string, at: string) =>
      c
        .prepare(
          'INSERT INTO notes (title, content, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run(`Title ${content}`, content, 'inbox', stamp, at)
    insert(hostDb, 'host edit', later)
    insert(guestDb, 'guest edit', stamp)

    const conflicts: import('../src/server/nearby/session-runner').ObservedConflict[] = []
    const sessionId = 'sess-loopback-e'
    const mk = (role: 'host' | 'guest') =>
      new core.SyncSession({
        id: sessionId,
        peerId: `peer-${role}-e`,
        transport: 'lan',
        role,
        recorder: recordsIntoSink().recorder,
      })
    const host = runner.createHostSession({
      session: mk('host'),
      changeSet: db.backupAll(hostDb),
      executor: db.createMergeBackupExecutor(hostDb),
    })
    const listener = await startListener(sessionId, TOKEN, host.handlers)
    try {
      const result = await runner.runGuestSession({
        session: mk('guest'),
        endpoint: { host: '127.0.0.1', port: listener.port, sessionId, token: TOKEN },
        executor: db.createMergeBackupExecutor(guestDb, {
          onConflict: (conflict) => conflicts.push(conflict),
        }),
        observedConflicts: () => conflicts,
      })
      expect(result.ok).toBe(true)
      expect(conflicts.length).toBeGreaterThan(0)
      // The newer write wins either way; surfacing never changes the merge result.
      const row = guestDb.prepare('SELECT content FROM notes').get() as { content: string }
      expect(row.content).toBe('host edit')
      expect(result.surfaced?.some((entry) => entry.field === 'title')).toBe(true)
      // `content` is not a prose field in LSYN-033, so it resolves without surfacing.
      expect(result.surfaced?.some((entry) => entry.field === 'content')).toBe(false)
      expect(result.surfaced?.[0]?.history.kind).toBe('conflict_loser')
    } finally {
      await listener.close()
    }
  })

  it('resumes a broken transfer and asks only for the chunks it is missing', async () => {
    const hostDb = await freshDb('host-f')
    const now = new Date().toISOString()
    hostDb
      .prepare(
        'INSERT INTO notes (title, content, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run('Long note', 'x'.repeat(4000), 'inbox', now, now)
    const guestDb = await freshDb('guest-f')

    const sessionId = 'sess-loopback-f'
    const built = await core.buildSessionManifest(
      sessionId,
      [runner.encodeChangeSet(db.backupAll(hostDb))],
      { targetBytes: 400 },
    )
    expect(built.manifest.chunks.length).toBeGreaterThan(2)

    let failOnSecond = true
    const fetched: number[] = []
    const handlers: import('@learning-hub/core').LanSessionHandlers = {
      manifest: () => ({
        status: 200,
        headers: { 'content-type': 'application/json' },
        body: new TextEncoder().encode(JSON.stringify(built.manifest)),
      }),
      fetchChunk: (chunkId) => {
        const index = Number.parseInt(chunkId, 10)
        fetched.push(index)
        if (failOnSecond && index === 1) return { status: 503, body: new Uint8Array(0) }
        return { status: 200, body: built.payloads[index] as Uint8Array }
      },
      pushChunk: () => ({ status: 200, body: new Uint8Array(0) }),
      ack: () => ({ status: 200, body: new Uint8Array(0) }),
    }
    const listener = await startListener(sessionId, TOKEN, handlers)
    const endpoint = { host: '127.0.0.1', port: listener.port, sessionId, token: TOKEN }
    const resume = new Map<string, Uint8Array>()
    const mkGuest = () =>
      new core.SyncSession({
        id: sessionId,
        peerId: 'peer-guest-f',
        transport: 'lan',
        role: 'guest',
        recorder: recordsIntoSink().recorder,
      })

    try {
      const first = await runner.runGuestSession({
        session: mkGuest(),
        endpoint,
        executor: db.createMergeBackupExecutor(guestDb),
        resume,
      })
      expect(first.ok).toBe(false)
      expect(first.error?.code).toBe('http')
      expect(resume.size).toBe(1)
      expect(noteTitles(guestDb)).toEqual([])

      // Second attempt: the chunk that already landed is not asked for again.
      failOnSecond = false
      fetched.length = 0
      const second = await runner.runGuestSession({
        session: mkGuest(),
        endpoint,
        executor: db.createMergeBackupExecutor(guestDb),
        resume,
      })
      expect(second.ok).toBe(true)
      expect(second.resumedChunks).toBe(1)
      expect(fetched.length).toBe(built.manifest.chunks.length - 1)
      expect(fetched).not.toContain(0)
      expect(noteTitles(guestDb)).toEqual(['Long note'])
    } finally {
      await listener.close()
    }
  })
})

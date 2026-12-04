import { beforeAll, describe, expect, it } from 'vitest'
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { OwnerRequest as Request, ownerActorId, ownerHeaders } from './helpers/principal'
// Isolated temp database: the migrations run for real when the db package initialises.
const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-safety-')), 'test.db')
process.env.LEARNING_HUB_DB = dbPath
let backup: typeof import('../src/server/handlers/backup/route')
let safety: typeof import('../src/server/handlers/backup/safety/route')
let db: typeof import('@learning-hub/db')
beforeAll(async () => {
  db = await import('@learning-hub/db')
  backup = await import('../src/server/handlers/backup/route')
  safety = await import('../src/server/handlers/backup/safety/route')
  ownerHeaders()
})
const deckNames = () =>
  (db.getRawDb().prepare('SELECT name FROM decks ORDER BY id').all() as { name: string }[]).map(
    (d) => d.name,
  )
const addDeck = (id: number, name: string) =>
  db
    .getRawDb()
    .prepare(
      "INSERT INTO decks (id, name, description, created_at) VALUES (?, ?, 'x', '2026-01-01T00:00:00.000Z')",
    )
    .run(id, name)
const post = (url: string, body: unknown) =>
  new Request(`http://localhost${url}`, { method: 'POST', body: JSON.stringify(body) })
const get = (url: string) => new Request(`http://localhost${url}`)
const dir = () => join(dirname(dbPath), 'restore-safety')

describe('restore safety net', () => {
  it('lists nothing before any restore', async () => {
    const r = await safety.GET(get('/api/backup/safety'))
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect((await r.json()).snapshots).toEqual([])
  })

  it('a Full Replace keeps a copy of what it replaced, and undo puts it back', async () => {
    addDeck(1, 'Mine one')
    addDeck(2, 'Mine two')
    // Same sessions as now (a restore replaces them too), different decks, no stale checksum.
    const now = db.backupAll()
    const { checksum: _drop, ...rest } = now
    const other = {
      ...rest,
      tables: {
        ...rest.tables,
        decks: [{ ...now.tables.decks![0]!, id: 9, name: 'From the wrong file' }],
      },
    }
    const r = await backup.POST(post('/api/backup', other))
    expect(r.status).toBe(200)
    const done = await r.json()
    expect(done.safetyCopy).toMatch(/^pre-replace-/)
    expect(deckNames()).toEqual(['From the wrong file'])

    const list = (await (await safety.GET(get('/api/backup/safety'))).json()).snapshots
    expect(list).toHaveLength(1)
    expect(list[0].id).toBe(done.safetyCopy)

    const undo = await safety.POST(
      post('/api/backup/safety', { id: done.safetyCopy, confirm: 'UNDO' }),
    )
    expect(undo.status).toBe(200)
    expect(deckNames()).toEqual(['Mine one', 'Mine two'])
    // The undo took its own copy first, so it can be undone too.
    const after = (await (await safety.GET(get('/api/backup/safety'))).json()).snapshots
    expect(after.map((s: { reason: string }) => s.reason).sort()).toEqual(['replace', 'undo'])
  })

  it('does not restore without the confirm word, and changes nothing', async () => {
    const before = deckNames()
    const id = (await (await safety.GET(get('/api/backup/safety'))).json()).snapshots[0].id
    const r = await safety.POST(post('/api/backup/safety', { id, confirm: 'undo' }))
    expect(r.status).toBe(400)
    expect(deckNames()).toEqual(before)
  })

  it.each(['../../etc/passwd', 'pre-replace-20261203T001200123Z.json/../x', 42, null])(
    'refuses a path-shaped or unknown id %j',
    async (id) => {
      const r = await safety.POST(post('/api/backup/safety', { id, confirm: 'UNDO' }))
      expect(r.status).toBe(400)
    },
  )

  it('answers 404 for a well-formed id whose file is gone', async () => {
    const r = await safety.POST(
      post('/api/backup/safety', { id: 'pre-replace-20200101T000000000Z.json', confirm: 'UNDO' }),
    )
    expect(r.status).toBe(404)
  })

  it('a rejected restore file leaves the data in place (the copy is harmless)', async () => {
    const before = deckNames()
    const r = await backup.POST(post('/api/backup', { version: 99, exportedAt: 'x', tables: {} }))
    expect(r.status).toBe(400)
    expect(deckNames()).toEqual(before)
  })

  it('keeps only the newest three copies and never deletes foreign files', async () => {
    writeFileSync(join(dir(), 'keep-me.txt'), 'not ours')
    for (let i = 0; i < 5; i++) {
      const r = await backup.POST(post('/api/backup', db.backupAll()))
      expect(r.status).toBe(200)
      await new Promise((res) => setTimeout(res, 3))
    }
    const mine = readdirSync(dir()).filter((n) => n.startsWith('pre-'))
    expect(mine.length).toBe(3)
    expect(existsSync(join(dir(), 'keep-me.txt'))).toBe(true)
    expect(readdirSync(dir()).some((n) => n.endsWith('.tmp'))).toBe(false)
  })

  it('merge mode takes no safety copy', async () => {
    const n = readdirSync(dir()).length
    const r = await backup.POST(post('/api/backup?mode=merge', db.backupAll()))
    expect(r.status).toBe(200)
    expect(readdirSync(dir()).length).toBe(n)
  })
})

describe('a Full Replace keeps this device signed in', () => {
  const sessions = () =>
    db.getRawDb().prepare('SELECT id, token_hash FROM user_sessions ORDER BY id').all() as {
      id: string
      token_hash: string | null
    }[]

  it('keeps the current session when the file carries none, and the next request still authenticates', async () => {
    const before = sessions()
    expect(before.length).toBeGreaterThan(0)
    const { checksum: _c, ...rest } = db.backupAll()
    const r = await backup.POST(
      post('/api/backup', { ...rest, tables: { ...rest.tables, user_sessions: [] } }),
    )
    expect(r.status).toBe(200)
    expect(sessions()).toEqual(before)
    const next = await safety.GET(get('/api/backup/safety'))
    expect(next.status).toBe(200)
  })

  it('does not let session rows that arrive in a file authenticate here', async () => {
    const before = sessions()
    const { checksum: _c, ...rest } = db.backupAll()
    const template = db.getRawDb().prepare('SELECT * FROM user_sessions LIMIT 1').get() as Record<
      string,
      unknown
    >
    const foreign = { ...template, id: 'sess-from-another-install', token_hash: 'f'.repeat(64) }
    const r = await backup.POST(
      post('/api/backup', {
        ...rest,
        tables: { ...rest.tables, user_sessions: [...(rest.tables.user_sessions ?? []), foreign] },
      }),
    )
    expect(r.status).toBe(200)
    expect(sessions()).toEqual(before)
    expect(sessions().some((s) => s.id === 'sess-from-another-install')).toBe(false)
  })

  it('undo also keeps the session', async () => {
    const before = sessions()
    const id = (await (await safety.GET(get('/api/backup/safety'))).json()).snapshots[0].id
    const r = await safety.POST(post('/api/backup/safety', { id, confirm: 'UNDO' }))
    expect(r.status).toBe(200)
    expect(sessions()).toEqual(before)
  })
})

describe('a restore file cannot create or revive a session (auth)', () => {
  const FAR = '2999-01-01T00:00:00.000Z'
  const addSession = async (id: string, revokedAt: string | null) => {
    const core = await import('@learning-hub/core')
    const token = core.generateSessionToken()
    db.getRawDb()
      .prepare(
        `INSERT INTO user_sessions (id, actor_id, kind, device_label, created_at, last_seen_at, absolute_expires_at, revoked_at, persistent, token_hash)
         VALUES (?, ?, 'browser', 'x', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', ?, ?, 0, ?)`,
      )
      .run(id, ownerActorId(), FAR, revokedAt, core.hashSessionToken(token))
    return token
  }
  const withCookie = (token: string) =>
    new Request('http://localhost/api/backup/safety', {
      headers: { cookie: `lh_session=${encodeURIComponent(token)}` },
    })

  it('a session planted in the file does not authenticate after the restore', async () => {
    const planted = await addSession('planted-by-file', null)
    // The file is a snapshot that contains the planted row; the live row is then removed, so the
    // only place the token exists is the file the learner restores.
    const { checksum: _c, ...file } = db.backupAll()
    db.getRawDb().prepare("DELETE FROM user_sessions WHERE id = 'planted-by-file'").run()
    expect((await safety.GET(withCookie(planted))).status).toBe(401)
    const r = await backup.POST(post('/api/backup', file))
    expect(r.status).toBe(200)
    expect((await safety.GET(withCookie(planted))).status).toBe(401)
  })

  it('a session ended after the backup was taken stays ended after restoring that backup', async () => {
    const token = await addSession('later-ended', null)
    const { checksum: _c, ...old } = db.backupAll()
    db.getRawDb()
      .prepare(
        "UPDATE user_sessions SET revoked_at = '2026-12-03T00:00:00.000Z' WHERE id = 'later-ended'",
      )
      .run()
    expect((await safety.GET(withCookie(token))).status).toBe(401)
    const r = await backup.POST(post('/api/backup', old))
    expect(r.status).toBe(200)
    expect((await safety.GET(withCookie(token))).status).toBe(401)
  })
})

describe('a restore file cannot change who owns the install or which keys and secrets exist', () => {
  const dump = () => {
    const t = db.backupAll().tables
    return JSON.stringify({
      owner: t.owner_identity,
      pairings: t.owner_pairings,
      keys: t.api_keys,
      secrets: t.install_secrets,
    })
  }
  it('keeps owner_identity, owner_pairings, api_keys and install_secrets as they were', async () => {
    const raw = db.getRawDb()
    raw
      .prepare(
        "INSERT INTO install_secrets (name, value, created_at) VALUES ('local-signing', 'local-value', 1)",
      )
      .run()
    raw
      .prepare(
        "INSERT INTO api_keys (id, workspace_id, principal_id, label, prefix, hash, scopes, created_at, revoked_at) VALUES ('key_local', 'w', 'p', 'local', 'lhk_localpref', 'h', '[]', 1, '2026-01-01')",
      )
      .run()
    const before = dump()
    const now = db.backupAll()
    const { checksum: _c, ...file } = now
    const t = file.tables as Record<string, Record<string, unknown>[]>
    t.owner_identity = t.owner_identity!.map((r) => ({ ...r, actor_id: 'actor-chosen-by-file' }))
    t.owner_pairings = [
      {
        id: 'pair-planted',
        code_hash: 'a'.repeat(64),
        created_at: '2026-12-03T00:00:00.000Z',
        expires_at: '2999-01-01T00:00:00.000Z',
        consumed_at: null,
        owner_mode: 'fresh',
        adopt_actor_id: null,
        issued_via: 'cli',
      },
    ]
    t.api_keys = [
      {
        id: 'key_planted',
        workspace_id: 'w',
        principal_id: 'p',
        label: 'planted',
        prefix: 'lhk_plantedp',
        hash: 'b'.repeat(64),
        scopes: '["*"]',
        expires_at: null,
        last_used_at: null,
        last_used_route: null,
        created_at: 1,
        revoked_at: null,
      },
    ]
    t.install_secrets = [
      { name: 'local-signing', value: 'value-from-file', created_at: 2 },
      { name: 'planted', value: 'x', created_at: 2 },
    ]
    const r = await backup.POST(post('/api/backup', file))
    expect(r.status).toBe(200)
    expect(dump()).toBe(before)
  })
})

describe('the downloaded backup carries no credentials', () => {
  it('blanks the six auth tables, keeps the rest, and still verifies', async () => {
    db.getRawDb()
      .prepare(
        "INSERT OR REPLACE INTO install_secrets (name, value, created_at) VALUES ('export-check', 'super-secret-value', 1)",
      )
      .run()
    const r = await backup.GET(new Request('http://localhost/api/backup'))
    expect(r.status).toBe(200)
    const text = await r.text()
    expect(text).not.toContain('super-secret-value')
    const file = JSON.parse(text)
    for (const t of [
      'user_sessions',
      'owner_identity',
      'owner_pairings',
      'owner_pairing_failures',
      'api_keys',
      'install_secrets',
    ]) {
      expect(file.tables[t]).toEqual([])
    }
    expect(Object.keys(file.tables).length).toBeGreaterThan(50)
    // The file restores cleanly (checksum restamped) and the install keeps its own auth rows.
    const secretsBefore = JSON.stringify(db.backupAll().tables.install_secrets)
    const ok = await backup.POST(
      new Request('http://localhost/api/backup', { method: 'POST', body: text }),
    )
    expect(ok.status).toBe(200)
    expect(JSON.stringify(db.backupAll().tables.install_secrets)).toBe(secretsBefore)
  })
})

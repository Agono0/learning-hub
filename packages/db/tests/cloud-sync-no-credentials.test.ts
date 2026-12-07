/**
 * The cloud sync push must not upload credentials. It builds on `backupAll()`, which exports the
 * session, owner, pairing, API key and install secret tables; the push blanks them before upload.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'
import { executeCloudSync } from '../src/cloud-sync'

const CREDENTIAL_TABLES = [
  'user_sessions',
  'owner_identity',
  'owner_pairings',
  'owner_pairing_failures',
  'api_keys',
  'install_secrets',
]

function createDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  return raw
}

async function pushOnce(raw: RawSqliteHandle): Promise<string> {
  let body = ''
  const fetchFn = async (_url: unknown, init?: RequestInit) => {
    if (init?.method === 'PUT') body = String(init.body)
    return new Response(init?.method === 'GET' ? null : 'ok', {
      status: init?.method === 'GET' ? 404 : 201,
    })
  }
  await executeCloudSync({
    action: 'push',
    database: raw,
    fetchFn,
    override: {
      provider: 'webdav',
      config: { url: 'https://example.test/lh-sync.json' },
      encryptionEnabled: false,
    },
  })
  return body
}

describe('cloud sync push', () => {
  it('uploads no session, owner, pairing, key or secret rows, and still uploads real content', async () => {
    const raw = createDb()
    raw
      .prepare(
        "INSERT INTO install_secrets (name, value, created_at) VALUES ('hook-signing', 'TOP-SECRET-SIGNING-VALUE', 1)",
      )
      .run()
    raw
      .prepare(
        "INSERT INTO api_keys (id, workspace_id, principal_id, label, prefix, hash, scopes, created_at) VALUES ('k','w','p','l','lhk_pref','KEYHASH-VALUE','[]',1)",
      )
      .run()
    raw
      .prepare(
        "INSERT INTO user_sessions (id, actor_id, kind, device_label, created_at, last_seen_at, absolute_expires_at, persistent, token_hash) VALUES ('s','a','browser','x','2026-01-01','2026-01-01','2999-01-01',0,'SESSION-TOKEN-HASH')",
      )
      .run()
    raw
      .prepare(
        "INSERT INTO owner_pairings (id, code_hash, created_at, expires_at, owner_mode, issued_via) VALUES ('p','PAIRING-CODE-HASH','2026-01-01','2999-01-01','fresh','cli')",
      )
      .run()
    raw
      .prepare(
        "INSERT INTO decks (id, name, description, created_at) VALUES (1, 'Biology', 'x', '2026-01-01T00:00:00.000Z')",
      )
      .run()
    const body = await pushOnce(raw)
    expect(body.length).toBeGreaterThan(0)
    for (const secret of [
      'TOP-SECRET-SIGNING-VALUE',
      'KEYHASH-VALUE',
      'SESSION-TOKEN-HASH',
      'PAIRING-CODE-HASH',
    ]) {
      expect(body).not.toContain(secret)
    }
    const tables = JSON.parse(body).tables as Record<string, unknown[]>
    // The exclusion moved out of this caller and into `DEVICE_LOCAL_TABLES`, so a credential table
    // may now be present in the envelope with no rows in it. What must never happen is a row
    // leaving the device, which is what this still proves for every one of them.
    for (const t of CREDENTIAL_TABLES) expect(tables[t] ?? []).toHaveLength(0)
    // The other half of the point: the exclusion must not have turned into "upload nothing".
    expect(tables.decks).toHaveLength(1)
  })
})

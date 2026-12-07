/**
 * A gist that holds no file by the configured name is refused, not read as whichever file the API
 * listed first.
 *
 * `githubPull` ended its gist lookup with `data.files?.[filename] ?? Object.values(data.files)[0]`,
 * so pointing Cloud Sync at a gist whose files are named something else pulled a different file's
 * bytes and the merge treated them as the sync snapshot. Nothing downstream could tell: the pull
 * reported success and restored whatever that file happened to hold.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'
import { executeCloudSync, type FetchLike } from '../src/cloud-sync'

const FILENAME = 'learning-hub-sync.json'

function createDb(): RawSqliteHandle {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  return raw
}

/** A gist endpoint holding `files`, and a 404 for anything else. */
function gistFetch(files?: Record<string, { content?: string }>): FetchLike {
  return async (input) => {
    const url = String(input)
    if (url.includes('api.github.com/gists/')) {
      return Response.json({ updated_at: '2026-01-01T00:00:00.000Z', files })
    }
    return new Response('not found', { status: 404 })
  }
}

/** `action: 'test'` runs the provider pull and reports whether it produced content, without merging. */
function pull(fetchFn: FetchLike) {
  return executeCloudSync({
    action: 'test',
    database: createDb(),
    override: {
      provider: 'github',
      config: { token: 'test-token', target: 'gist', gistId: 'GIST1', filename: FILENAME },
      encryptionEnabled: false,
    },
    fetchFn,
  })
}

describe('GitHub gist pull and the configured filename', () => {
  it('refuses a gist where no file carries the configured name, and names the files it holds', async () => {
    const fetchFn = gistFetch({
      'notes.json': { content: '{"this":"is not the sync snapshot"}' },
      'other.json': { content: '{"nor":"is this"}' },
    })
    await expect(pull(fetchFn)).rejects.toThrow(
      `GitHub Gist GIST1 has no file named "${FILENAME}". It holds: notes.json, other.json.`,
    )
  })

  it('takes a gist that holds exactly one file, whatever it is called', async () => {
    const res = await pull(gistFetch({ 'some-other-name.json': { content: '{"ok":true}' } }))
    expect(res.ok).toBe(true)
    expect(res.pulled).toBe(true)
  })

  it('takes the file that carries the configured name when the gist holds several', async () => {
    const res = await pull(
      gistFetch({
        'aaa.json': { content: undefined },
        [FILENAME]: { content: '{"ok":true}' },
      }),
    )
    expect(res.pulled).toBe(true)
  })

  it('reports no content for a gist with no files at all, and does not throw', async () => {
    const res = await pull(gistFetch(undefined))
    expect(res.ok).toBe(true)
    expect(res.pulled).toBe(false)
  })
})

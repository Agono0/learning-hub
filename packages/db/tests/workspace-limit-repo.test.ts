/**
 * The workspace cap (PGS-007, `MAX_WORKSPACES`): the refusal says what the limit is and what to do
 * about it, and it says it on both paths that can hit it — creating past the cap and restoring into
 * a full account. The number comes from the constant, so the sentence cannot drift away from the
 * rule that enforces it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { MAX_WORKSPACES } from '@learning-hub/core/workspaces/index'
import {
  createPageWorkspace,
  deletePageWorkspace,
  initDb,
  listPageWorkspaces,
  restorePageWorkspace,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'wslimit-')), 'db.sqlite') })
  setDb(db)
})

/** The refusal a thrown `PageError` carries, as a sentence. */
function refusal(run: () => unknown): string {
  try {
    run()
  } catch (error) {
    return (error as Error).message
  }
  throw new Error('expected a refusal, and the call succeeded')
}

describe('the workspace cap', () => {
  it('refuses the one past the cap with the number and the two ways forward', () => {
    for (let i = 0; i < MAX_WORKSPACES; i += 1) createPageWorkspace(`Space ${i}`, db)
    expect(listPageWorkspaces(db)).toHaveLength(MAX_WORKSPACES)

    const message = refusal(() => createPageWorkspace('One too many', db))
    expect(message).toContain(String(MAX_WORKSPACES))
    expect(message).toContain('Delete one')
    expect(message).toContain('restore')
  })

  it('refuses a restore into a full account, and says what to do first', () => {
    const full = listPageWorkspaces(db)
    expect(full).toHaveLength(MAX_WORKSPACES)
    const oldest = full[0]!
    deletePageWorkspace(oldest.id, oldest.name, { db })
    // The cap counts live workspaces, so a delete makes room again; fill it back up.
    createPageWorkspace('Replacement', db)
    const message = refusal(() => restorePageWorkspace(oldest.id, { db }))
    expect(message).toContain(String(MAX_WORKSPACES))
    expect(message).toContain('Delete one')
  })
})

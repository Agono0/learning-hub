/**
 * The seven vault-epoch triggers, written the way the product writes content (spec 27, ENC-294).
 *
 * Migration 622 stamps `vault_epoch` from a trigger, not from each writer, so the guard lives in the
 * database and only in the database. The schema test beside this one (`workspace-vault-epoch-content-
 * migration.test.ts`) pins the seven trigger names, so a migration that drops or renames one fails.
 * It cannot catch the other half: a trigger that still exists and no longer stamps. Nothing else in
 * the tree catches that either - dropping all seven left the suite green - so these tests write a
 * plain row through the repo for each family and read the stamped number back.
 *
 * **Coverage, exactly: six of the seven triggers have a write test here, and none of the six has ever
 * executed.** The six are the `_ins`/`_upd` pairs on `workspace_page_bodies`, `workspace_blocks` and
 * `workspace_canvases`, plus `workspace_files _ins`. The seventh, `workspace_page_bodies _upd`, is
 * the markdown-save case below and nothing else reaches it: 622 creates the update trigger as
 * `AFTER UPDATE OF <contentColumns>` (`migrations/622-vault-content-epoch.ts:95-103`, columns at
 * `:44-66`), which for the body is `blocks, legacy_content`, so only a write that names one of those
 * fires it. A block edit writes `blocksMigratedAt` and names neither, which is why the block test
 * asserts the body does NOT move (#8616).
 *
 * Two rules for anything added here:
 *
 * 1. The write states no epoch. A test that passes `vault_epoch` proves the writer, not the trigger.
 *    Every call below goes through a repo function that has no epoch parameter at all.
 * 2. The workspace sits at an epoch other than 1 first. The column default is 1 and the insert
 *    trigger only fires when the writer left the default, so a workspace with no epoch row would
 *    make "stamped" and "untouched default" the same number.
 *
 * NOT RUN. There is no CI in this repo to run it: 17 workflow files are `disabled_manually` and the
 * only active entry is Dependabot's own updater, so a pull request head and main both get zero
 * check-runs. The command is `npx vitest run packages/db/tests/vault-epoch-writes.test.ts` and it has
 * not been executed. Do not describe this file as proving the guards until it has: six of the seven
 * triggers have a write test here, and none of the six has run either.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { and, eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { textToRuns } from '@learning-hub/core/blocks/index'
import { createWorkspace, initDb, setDb, type LearningHubDB } from '../src/index'
import { insertPageBlock, updatePageBlock } from '../src/repos/blocks'
import { createStoredPage, updateStoredPage } from '../src/repos/pages'
import {
  createWorkspaceCanvas,
  storeWorkspaceFile,
  updateWorkspaceCanvas,
} from '../src/repos/vault'
import {
  workspaceBlocks,
  workspaceCanvases,
  workspaceFiles,
  workspacePageBodies,
  workspaceVaultEpochs,
} from '../src/schema'

let db: LearningHubDB
const NOW = '2026-12-08T09:00:00.000Z'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-vault-epoch-writes-')), 'db.sqlite') })
  setDb(db)
})

function newWorkspace(): string {
  const created = createWorkspace(
    {
      name: 'Studio',
      slug: `studio-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@studio.com',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  return created.workspaceId
}

/** Move the workspace to `epoch` the way a real bump does, so the trigger has a number to stamp. */
function setEpoch(workspaceId: string, epoch: number): void {
  db.insert(workspaceVaultEpochs)
    .values({
      workspaceId,
      epoch,
      previousEpoch: epoch - 1,
      reason: 'member_removed',
      actorId: 'u-test',
      at: NOW,
    })
    .run()
}

function bodyEpoch(pageId: string): number {
  const row = db
    .select()
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, pageId))
    .get()
  return row!.vaultEpoch
}

function blockEpoch(pageId: string, id: string): number {
  const row = db
    .select()
    .from(workspaceBlocks)
    .where(and(eq(workspaceBlocks.pageId, pageId), eq(workspaceBlocks.id, id)))
    .get()
  return row!.vaultEpoch
}

describe('workspace_page_bodies and workspace_blocks', () => {
  it('stamps the body and the block on a plain insert, at the epoch in force', () => {
    const workspaceId = newWorkspace()
    setEpoch(workspaceId, 2)
    const pageId = `page-${Math.random().toString(36).slice(2, 10)}`
    createStoredPage({ workspaceId, id: pageId, title: 'Notes' }, db)

    insertPageBlock({ id: 'b1', pageId, type: 'paragraph', text: textToRuns('hello') }, { db })

    expect(bodyEpoch(pageId)).toBe(2)
    expect(blockEpoch(pageId, 'b1')).toBe(2)
  })

  it('restamps the block when the content is rewritten at a newer epoch, and leaves the body alone', () => {
    const workspaceId = newWorkspace()
    setEpoch(workspaceId, 2)
    const pageId = `page-${Math.random().toString(36).slice(2, 10)}`
    createStoredPage({ workspaceId, id: pageId, title: 'Notes' }, db)
    insertPageBlock({ id: 'b1', pageId, type: 'paragraph', text: textToRuns('hello') }, { db })

    setEpoch(workspaceId, 3)
    updatePageBlock(pageId, 'b1', { text: textToRuns('changed') }, { db })

    expect(blockEpoch(pageId, 'b1')).toBe(3)
    // The negative, and the reason the body needs its own case below. `applyOp` touches the body row
    // only through `migrateLocked`, which sets `blocksMigratedAt` (repos/blocks.ts:158) and returns
    // early once it is set, so a block edit cannot move the body's epoch. Asserting that it does was
    // asserting something the schema cannot do (#8616).
    expect(bodyEpoch(pageId)).toBe(2)
  })
})

describe('workspace_page_bodies _upd', () => {
  it('restamps the body when a markdown save rewrites it', () => {
    const workspaceId = newWorkspace()
    setEpoch(workspaceId, 2)
    const pageId = `page-${Math.random().toString(36).slice(2, 10)}`
    createStoredPage({ workspaceId, id: pageId, title: 'Notes' }, db)

    setEpoch(workspaceId, 3)
    // The write this trigger is `AFTER UPDATE OF`: pages.ts:782-785 upserts the body with
    // `set: { blocks, updatedAt }`, so a markdown save names the column and a block edit does not.
    updateStoredPage(pageId, workspaceId, { markdown: 'rewritten body' }, db)

    expect(bodyEpoch(pageId)).toBe(3)
  })
})

describe('workspace_canvases', () => {
  it('stamps a canvas on create and restamps it when its doc is rewritten', () => {
    const workspaceId = newWorkspace()
    setEpoch(workspaceId, 2)

    const created = createWorkspaceCanvas(workspaceId, { title: 'Board' }, db)
    const afterCreate = db
      .select()
      .from(workspaceCanvases)
      .where(eq(workspaceCanvases.id, created.id))
      .get()
    expect(afterCreate!.vaultEpoch).toBe(2)

    setEpoch(workspaceId, 3)
    updateWorkspaceCanvas(created.id, workspaceId, { doc: { nodes: [] } }, db)
    const afterUpdate = db
      .select()
      .from(workspaceCanvases)
      .where(eq(workspaceCanvases.id, created.id))
      .get()
    expect(afterUpdate!.vaultEpoch).toBe(3)
  })
})

describe('workspace_files', () => {
  it('stamps a stored file at the epoch in force', () => {
    const workspaceId = newWorkspace()
    setEpoch(workspaceId, 2)

    const stored = storeWorkspaceFile(
      workspaceId,
      { name: 'note.txt', bytes: new TextEncoder().encode('sealed') },
      db,
    )
    const row = db.select().from(workspaceFiles).where(eq(workspaceFiles.id, stored.id)).get()
    expect(row!.vaultEpoch).toBe(2)
  })

  // No update case here, and that is the trigger list, not an omission: 622 gives workspace_files an
  // `_ins` trigger only, because a file's bytes live in the content-addressed blob table and the row
  // itself carries no content column to rewrite. Three `_ins`/`_upd` pairs plus this one is the seven.
})

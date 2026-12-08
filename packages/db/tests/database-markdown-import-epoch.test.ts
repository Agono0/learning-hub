/**
 * The trigger, not the writer (#7990).
 *
 * `importStoredMarkdown` inserts each row page's body with `{ pageId, blocks, updatedAt }` and no
 * epoch (`database-markdown-import.ts:113`). Nothing in that writer reads the epoch or mentions it,
 * so `workspace_page_bodies_vault_epoch_ins` is the only thing that can put the epoch in force on
 * the row. The bump happens before the import: a row that came back at the old epoch would mean the
 * trigger did not fire.
 *
 * The two-step preview-then-commit is the flow the CSV import test uses, and the one the route
 * takes: no fingerprint means preview, the preview's fingerprint means commit.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { initDb, type LearningHubDB } from '../src/index'
import { workspacePageBodies } from '../src/schema'
import { createPageWorkspace } from '../src/repos/workspaces'
import { createStoredDatabase, getStoredDatabase } from '../src/repos/databases'
import { importStoredMarkdown } from '../src/repos/database-markdown-import'
import { bumpEpoch } from '../src/repos/workspace-vault-epochs'
import type { MarkdownFile } from '@learning-hub/core/databases/index'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'database-markdown-epoch-')), 'db.sqlite'),
  })
})

const bodyEpoch = (pageId: string): number | undefined =>
  db
    .select({ epoch: workspacePageBodies.vaultEpoch })
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, pageId))
    .get()?.epoch

it('stamps the row bodies a Markdown import writes with the epoch in force', () => {
  const workspace = createPageWorkspace('Markdown', db)
  const database = createStoredDatabase({ workspaceId: workspace.id, title: 'Notes' }, db)
  const files: MarkdownFile[] = [
    { name: 'one.md', text: '---\nScore: 1\n---\nfirst body' },
    { name: 'two.md', text: 'second body' },
  ]
  const bumped = bumpEpoch(
    {
      workspaceId: workspace.id,
      actorId: 'me',
      reason: 'rotation',
      at: new Date().toISOString(),
    },
    { db },
  )

  const preview = importStoredMarkdown(database.id, workspace.id, files, undefined, db)
  expect(preview.committed).toBe(false)
  const committed = importStoredMarkdown(
    database.id,
    workspace.id,
    files,
    preview.plan.fingerprint,
    db,
  )
  expect(committed.committed).toBe(true)

  const rows = getStoredDatabase(database.id, workspace.id, db).rows
  expect(rows.length).toBeGreaterThan(0)
  for (const row of rows) expect(bodyEpoch(row.pageId)).toBe(bumped.epoch)
})

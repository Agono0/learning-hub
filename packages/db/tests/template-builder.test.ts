/**
 * Template builder storage (spec 49): migration 136 creates the four tables idempotently, and
 * the repo keeps drafts, immutable releases, installed copies and the one-transaction update.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '@learning-hub/core/template-doc'
import { installFromRelease } from '@learning-hub/core/template-package'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { templateBuilderMigration } from '../src/migrations/136-template-builder'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')

function release(text: string, over: Record<string, unknown> = {}): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A] },
      [A]: { id: A, kind: 'text', props: { text }, lock: 'input' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
    ...over,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'vtb-')), 'db.sqlite') })
}

describe('migration 136', () => {
  it('is registered in order and creates the tables idempotently', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toContain(136)
    expect(ids.indexOf(136)).toBeGreaterThan(ids.indexOf(131))
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    templateBuilderMigration.up(ctx)
    templateBuilderMigration.up(ctx)
    for (const t of [
      'template_drafts',
      'template_releases',
      'template_installs',
      'template_install_updates',
    ])
      expect(ctx.hasTable(t)).toBe(true)
    const cols = (raw.pragma('table_info(template_releases)') as { name: string }[]).map(
      (c) => c.name,
    )
    expect(cols).toEqual(['id', 'template_id', 'version', 'hash', 'doc_json', 'created_at'])
    const idx = (raw.pragma('index_list(template_releases)') as { name: string }[]).map(
      (i) => i.name,
    )
    expect(idx).toContain('template_releases_version_idx')
  })
})

describe('template builder repo', () => {
  it('saves, lists, gets and soft deletes drafts, keeping releases', async () => {
    const db = await setup()
    const {
      saveTemplateDraft,
      listTemplateDrafts,
      getTemplateDraft,
      deleteTemplateDraft,
      addTemplateRelease,
      listTemplateReleases,
    } = await import('../src/repos/template-builder')
    const doc = release('a')
    saveTemplateDraft(doc, 1000, db)
    saveTemplateDraft({ ...doc, title: 'T2' }, 2000, db)
    expect(listTemplateDrafts(db).map((d) => d.title)).toEqual(['T2'])
    expect(getTemplateDraft(doc.templateId, db)?.doc.nodes[A].props?.text).toBe('a')
    addTemplateRelease({ doc, version: '1.0.0', createdAt: 3000 }, db)
    expect(deleteTemplateDraft(doc.templateId, 4000, db)).toBe(true)
    expect(deleteTemplateDraft(doc.templateId, 5000, db)).toBe(false)
    expect(listTemplateDrafts(db)).toEqual([])
    expect(listTemplateReleases(doc.templateId, db).map((r) => r.version)).toEqual(['1.0.0'])
  })

  it('refuses a second release of the same version and a bad version', async () => {
    const db = await setup()
    const { addTemplateRelease, TemplateStoreError } = await import('../src/repos/template-builder')
    const doc = release('a')
    addTemplateRelease({ doc, version: '1.0.0' }, db)
    expect(() => addTemplateRelease({ doc: release('b'), version: '1.0.0' }, db)).toThrow(
      TemplateStoreError,
    )
    expect(() => addTemplateRelease({ doc, version: '1.0' }, db)).toThrow(TemplateStoreError)
    expect(() => addTemplateRelease({ doc, version: '1.1.0' }, db)).not.toThrow()
  })

  it('verifies the stored hash when listing releases', async () => {
    const db = await setup()
    const { addTemplateRelease, listTemplateReleases } =
      await import('../src/repos/template-builder')
    const { templateReleases } = await import('../src/schema')
    const { eq } = await import('drizzle-orm')
    const doc = release('a')
    addTemplateRelease({ doc, version: '1.0.0' }, db)
    db.update(templateReleases)
      .set({ hash: 'deadbeef' })
      .where(eq(templateReleases.templateId, doc.templateId))
      .run()
    expect(listTemplateReleases(doc.templateId, db)).toEqual([])
  })

  it('applies an update in one transaction and a repeat changes nothing', async () => {
    const db = await setup()
    const repo = await import('../src/repos/template-builder')
    const v1 = release('a')
    const v2 = release('b')
    repo.addTemplateRelease({ doc: v1, version: '1.0.0', createdAt: 1 }, db)
    repo.addTemplateRelease({ doc: v2, version: '1.0.1', createdAt: 2 }, db)
    repo.saveTemplateInstall('i1', installFromRelease(v1, '1.0.0'), 10, db)
    const first = repo.applyTemplateUpdate('i1', '1.0.1', 20, db)
    expect(first.ok && first.applied).toBe(true)
    const again = repo.applyTemplateUpdate('i1', '1.0.1', 30, db)
    expect(again.ok && !again.applied).toBe(true)
    const updates = repo.listInstallUpdates('i1', db)
    expect(updates.map((u) => [u.from, u.to])).toEqual([['1.0.0', '1.0.1']])
    expect(repo.listTemplateInstalls(db)[0]?.install.version).toBe('1.0.1')
    repo.removeTemplateInstall('i1', db)
    expect(repo.listTemplateInstalls(db)).toEqual([])
    expect(repo.listInstallUpdates('i1', db)).toEqual([])
    expect(repo.applyTemplateUpdate('i1', '1.0.1', 40, db).ok).toBe(false)
  })

  it('records the rights confirmation once and lists it with the release', async () => {
    const db = await setup()
    const { addTemplateRelease, confirmTemplateReleaseRights, listTemplateReleases } =
      await import('../src/repos/template-builder')
    const doc = release('a')
    addTemplateRelease({ doc, version: '1.0.0' }, db)
    expect(listTemplateReleases(doc.templateId, db)[0]?.rightsConfirmedAt).toBeUndefined()
    expect(
      confirmTemplateReleaseRights({ templateId: doc.templateId, version: '1.0.0', at: 111 }, db),
    ).toEqual({
      ok: true,
      rightsConfirmedAt: 111,
    })
    expect(
      confirmTemplateReleaseRights({ templateId: doc.templateId, version: '1.0.0', at: 222 }, db),
    ).toEqual({
      ok: true,
      rightsConfirmedAt: 111,
    })
    expect(listTemplateReleases(doc.templateId, db)[0]?.rightsConfirmedAt).toBe(111)
    expect(
      confirmTemplateReleaseRights({ templateId: doc.templateId, version: '9.9.9' }, db).ok,
    ).toBe(false)
  })

  it('migration 733 adds the column to a table made without it, twice over', async () => {
    const { templateRightsConfirmedMigration } =
      await import('../src/migrations/733-template-rights-confirmed')
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    templateBuilderMigration.up(ctx)
    templateRightsConfirmedMigration.up(ctx)
    templateRightsConfirmedMigration.up(ctx)
    const cols = (raw.pragma('table_info(template_releases)') as { name: string }[]).map(
      (c) => c.name,
    )
    expect(cols).toContain('rights_confirmed_at')
  })
})

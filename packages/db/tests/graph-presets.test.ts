/**
 * Graph presets and filters (spec 05.22 KNW-360, KNW-363, KNW-364): migration 193 and the repo.
 * The migration registers in `migrations/index.ts` at integration time (lane rule), so this test
 * applies it by hand and checks idempotence instead of registry membership.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { graphPresetsMigration } from '../src/migrations/193-graph-presets'
import { createMigrationContext } from '../src/migrations/runner'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'graphpresets-')), 'db.sqlite') })
}

async function setupWorkspace(db: unknown) {
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  return createPageWorkspace('Graph presets test', db as never)
}

const FILTER = {
  combine: 'all',
  conditions: [{ field: 'tag', operator: 'contains', value: 'math' }],
}

describe('migration 193', () => {
  it('creates both tables idempotently', async () => {
    const db = await setup()
    const { getRawDb } = await import('../src/index')
    const raw = getRawDb()
    const ctx = createMigrationContext(raw)
    graphPresetsMigration.up(ctx)
    expect(() => graphPresetsMigration.up(ctx)).not.toThrow()
    expect(graphPresetsMigration.id).toBe(193)
    expect(ctx.hasTable('graph_filters')).toBe(true)
    expect(ctx.hasTable('graph_presets')).toBe(true)
  })
})

describe('graph presets repo (KNW-363)', () => {
  it('creates, lists and reads back a preset with validated content', async () => {
    const db = await setup()
    const ws = await setupWorkspace(db)
    const { createGraphPreset, listGraphPresets } = await import('../src/repos/graph-presets')
    const p = createGraphPreset(
      { workspaceId: ws.id, ownerId: 'local', name: 'Math review', filter: FILTER, depth: 3 },
      db as never,
    )
    expect(p.depth).toBe(3)
    expect(p.direction).toBe('both')
    const list = listGraphPresets(ws.id, 'local', db as never)
    expect(list.map((x) => x.name)).toEqual(['Math review'])
    expect(list[0].filter).toEqual(FILTER)
  })

  it('rejects bad names, duplicate names, bad depth and bad filters', async () => {
    const db = await setup()
    const ws = await setupWorkspace(db)
    const { createGraphPreset } = await import('../src/repos/graph-presets')
    const base = { workspaceId: ws.id, ownerId: 'local', filter: FILTER }
    expect(() => createGraphPreset({ ...base, name: '' }, db as never)).toThrowError(/1 to 60/)
    expect(() => createGraphPreset({ ...base, name: 'x'.repeat(61) }, db as never)).toThrowError(
      /1 to 60/,
    )
    createGraphPreset({ ...base, name: 'Taken' }, db as never)
    expect(() => createGraphPreset({ ...base, name: 'Taken' }, db as never)).toThrowError(
      /already have/,
    )
    expect(() => createGraphPreset({ ...base, name: 'd', depth: 6 }, db as never)).toThrowError(
      /depth/,
    )
    expect(() =>
      createGraphPreset(
        { ...base, name: 'f', filter: { combine: 'xor', conditions: [] } },
        db as never,
      ),
    ).toThrowError(/filter/)
  })

  it('caps an owner at 30 presets (rule 3)', async () => {
    const db = await setup()
    const ws = await setupWorkspace(db)
    const { createGraphPreset } = await import('../src/repos/graph-presets')
    for (let i = 0; i < 30; i++) {
      createGraphPreset(
        { workspaceId: ws.id, ownerId: 'local', name: `p${i}`, filter: FILTER },
        db as never,
      )
    }
    expect(() =>
      createGraphPreset(
        { workspaceId: ws.id, ownerId: 'local', name: 'one more', filter: FILTER },
        db as never,
      ),
    ).toThrowError(/30 presets/)
  })

  it('only the owner edits, shares or deletes; copies survive unsharing (KNW-364)', async () => {
    const db = await setup()
    const ws = await setupWorkspace(db)
    const {
      createGraphPreset,
      copyGraphPreset,
      deleteGraphPreset,
      listGraphPresets,
      setGraphPresetScope,
      updateGraphPreset,
    } = await import('../src/repos/graph-presets')
    const p = createGraphPreset(
      { workspaceId: ws.id, ownerId: 'owner', name: 'Shared view', filter: FILTER },
      db as never,
    )
    expect(() =>
      updateGraphPreset(p.id, 'other', ws.id, { name: 'hijack' }, db as never),
    ).toThrowError(/owner/)
    expect(() => deleteGraphPreset(p.id, 'other', ws.id, db as never)).toThrowError(/owner/)
    // Not shared yet: another person cannot copy it, nor even see it.
    expect(() => copyGraphPreset(p.id, 'other', ws.id, db as never)).toThrowError(/not shared/)
    expect(listGraphPresets(ws.id, 'other', db as never)).toHaveLength(0)
    // Share to the workspace: visible read-only; copy to own presets.
    setGraphPresetScope(p.id, 'owner', ws.id, 'workspace', db as never)
    expect(listGraphPresets(ws.id, 'other', db as never).map((x) => x.name)).toEqual([
      'Shared view',
    ])
    const copy = copyGraphPreset(p.id, 'other', ws.id, db as never)
    expect(copy.ownerId).toBe('other')
    expect(copy.scope).toBe('personal')
    // Unsharing keeps the copy (rule 6).
    setGraphPresetScope(p.id, 'owner', ws.id, 'personal', db as never)
    const remaining = listGraphPresets(ws.id, 'other', db as never)
    expect(remaining.map((x) => x.id)).toEqual([copy.id])
    // Owner edits publish on save (rule 1).
    updateGraphPreset(p.id, 'owner', ws.id, { name: 'Shared view v2' }, db as never)
    setGraphPresetScope(p.id, 'owner', ws.id, 'workspace', db as never)
    expect(
      listGraphPresets(ws.id, 'other', db as never)
        .map((x) => x.name)
        .sort(),
    ).toEqual(['Shared view', 'Shared view v2'])
  })

  it('one default per kind and owner; setting one clears the others (rule 5)', async () => {
    const db = await setup()
    const ws = await setupWorkspace(db)
    const { createGraphPreset, setGraphPresetDefault, listGraphPresets } =
      await import('../src/repos/graph-presets')
    const a = createGraphPreset(
      { workspaceId: ws.id, ownerId: 'local', name: 'A', filter: FILTER },
      db as never,
    )
    const b = createGraphPreset(
      { workspaceId: ws.id, ownerId: 'local', name: 'B', filter: FILTER },
      db as never,
    )
    setGraphPresetDefault(a.id, 'local', ws.id, 'graph', true, db as never)
    setGraphPresetDefault(b.id, 'local', ws.id, 'graph', true, db as never)
    setGraphPresetDefault(a.id, 'local', ws.id, 'local', true, db as never)
    const list = listGraphPresets(ws.id, 'local', db as never)
    expect(list.find((x) => x.id === a.id)).toMatchObject({
      isDefaultGraph: false,
      isDefaultLocal: true,
    })
    expect(list.find((x) => x.id === b.id)).toMatchObject({
      isDefaultGraph: true,
      isDefaultLocal: false,
    })
    setGraphPresetDefault(b.id, 'local', ws.id, 'graph', false, db as never)
    expect(listGraphPresets(ws.id, 'local', db as never).every((x) => !x.isDefaultGraph)).toBe(true)
  })
})

describe('graph filters repo (KNW-360 data)', () => {
  it('saves, lists and deletes filters with owner checks', async () => {
    const db = await setup()
    const { saveGraphFilter, listGraphFilters, deleteGraphFilter } =
      await import('../src/repos/graph-presets')
    const f = saveGraphFilter({ ownerId: 'local', name: 'math only', filter: FILTER }, db as never)
    expect(listGraphFilters('local', db as never).map((x) => x.name)).toEqual(['math only'])
    expect(() => deleteGraphFilter(f.id, 'other', db as never)).toThrowError(/owner/)
    deleteGraphFilter(f.id, 'local', db as never)
    expect(listGraphFilters('local', db as never)).toHaveLength(0)
  })
})

describe('graph presets: a foreign id is not found, never forbidden (#8203)', () => {
  it('answers not-found for the owner naming a workspace the preset is not in', async () => {
    const db = await setup()
    const ws = await setupWorkspace(db)
    const other = await setupWorkspace(db)
    const { createGraphPreset, deleteGraphPreset, setGraphPresetScope, updateGraphPreset } =
      await import('../src/repos/graph-presets')
    const p = createGraphPreset(
      { workspaceId: ws.id, ownerId: 'owner', name: 'Mine', filter: FILTER },
      db as never,
    )
    // The owner, naming a workspace the preset is not in. Before this the refusal was `forbidden`,
    // which told the caller the id existed somewhere; it is the same not-found a missing id gets.
    expect(() =>
      updateGraphPreset(p.id, 'owner', other.id, { name: 'x' }, db as never),
    ).toThrowError(/not found/i)
    expect(() =>
      deleteGraphPreset(p.id, 'owner', other.id, db as never),
    ).toThrowError(/not found/i)
    expect(() =>
      setGraphPresetScope(p.id, 'owner', other.id, 'workspace', db as never),
    ).toThrowError(/not found/i)
  })
})

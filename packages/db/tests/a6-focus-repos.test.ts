/**
 * Repos for lane A6: the site block list, the scene catalog order and slots,
 * and saved mixer presets — against an isolated temp database.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { createDefaultScene } from '@learning-hub/core'

/** Every row in these tests is the install's own list: no actor owns it. */
const installScope = { actorId: null }

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-a6-repos-')), 'db.db')

let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('site block list repo (spec 37)', () => {
  it('stores a normalized entry and refuses a duplicate', () => {
    const added = db.addBlockEntry({ pattern: 'https://www.Reddit.com/r/all' }, installScope)
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(added.entry.pattern).toBe('reddit.com')
    expect(added.entry.scope).toBe('suffix')
    expect(db.addBlockEntry({ pattern: 'reddit.com' }, installScope)).toEqual({
      ok: false,
      error: 'duplicate',
    })
  })

  it('refuses credentials and single labels', () => {
    expect(db.addBlockEntry({ pattern: 'u:p@example.com' }, installScope)).toEqual({
      ok: false,
      error: 'credentials',
    })
    expect(db.addBlockEntry({ pattern: 'youtube' }, installScope)).toEqual({
      ok: false,
      error: 'invalid',
    })
  })

  it('exposes the list as core block rules', () => {
    const rules = db.listBlockRules(installScope)
    expect(rules.map((r) => r.pattern)).toContain('reddit.com')
    expect(rules[0]!.scope).toBe('suffix')
  })

  it('updates a note and deletes an entry', () => {
    const added = db.addBlockEntry({ pattern: 'twitter.com' }, installScope)
    expect(added.ok).toBe(true)
    if (!added.ok) return
    const updated = db.updateBlockEntry(added.entry.id, { note: 'after lunch' }, installScope)
    expect(updated.ok).toBe(true)
    if (!updated.ok) return
    expect(updated.entry.note).toBe('after lunch')
    expect(db.deleteBlockEntry(added.entry.id, installScope)).toBe(true)
    expect(db.deleteBlockEntry(added.entry.id, installScope)).toBe(false)
  })

  it('replaces the whole list atomically and rejects a bad line', () => {
    const ok = db.replaceBlockEntries(
      [{ pattern: 'a.example.com' }, { pattern: 'b.example.com' }],
      installScope,
    )
    expect(ok.ok).toBe(true)
    expect(
      db
        .listBlockEntries(installScope)
        .map((e) => e.pattern)
        .sort(),
    ).toEqual(['a.example.com', 'b.example.com'])
    const bad = db.replaceBlockEntries(
      [{ pattern: 'a.example.com' }, { pattern: '??' }],
      installScope,
    )
    expect(bad.ok).toBe(false)
    // Nothing was written by the refused save.
    expect(db.listBlockEntries(installScope)).toHaveLength(2)
  })

  it('counts hits per host and keeps the newest last', () => {
    const first = db.recordBlockHit({ host: 'a.example.com', pattern: 'a.example.com' })
    expect(first.hits).toBe(1)
    const second = db.recordBlockHit({ host: 'a.example.com', pattern: 'a.example.com' })
    expect(second.hits).toBe(2)
    expect(db.listBlockHits(5)[0]).toMatchObject({ host: 'a.example.com', hits: 2 })
  })

  it('appends navigation decisions and reads them newest first', () => {
    db.recordNavigationDecision({
      host: 'a.example.com',
      outcome: 'block',
      reason: 'blocklist',
      pattern: 'a.example.com',
    })
    db.recordNavigationDecision({ host: 'wikipedia.org', outcome: 'allow', reason: 'allowed' })
    const blocked = db.listNavigationDecisions({ outcome: 'block' })
    expect(blocked).toHaveLength(1)
    expect(blocked[0]!.host).toBe('a.example.com')
    expect(db.listNavigationDecisions()).toHaveLength(2)
  })
  it("keeps one actor's entries out of another's list, edit, delete and replace (#2421)", () => {
    const alice = { actorId: 'actor-alice' }
    const bob = { actorId: 'actor-bob' }
    const a = db.addBlockEntry({ pattern: 'alice.example.com' }, alice)
    expect(a.ok).toBe(true)
    if (!a.ok) return
    expect(db.listBlockEntries(bob)).toHaveLength(0)
    expect(db.updateBlockEntry(a.entry.id, { note: 'nope' }, bob)).toEqual({
      ok: false,
      error: 'missing',
    })
    expect(db.deleteBlockEntry(a.entry.id, bob)).toBe(false)
    // A whole-list replace is the caller's list only: bob's save does not delete alice's entry.
    db.replaceBlockEntries([{ pattern: 'bob.example.com' }], bob)
    expect(db.listBlockRules(alice).map((r) => r.pattern)).toEqual(['alice.example.com'])
    expect(db.listBlockRules(bob).map((r) => r.pattern)).toEqual(['bob.example.com'])
    expect(db.deleteBlockEntry(a.entry.id, alice)).toBe(true)
  })
})

describe('scene catalog repo (AMB-1203, AMB-1206)', () => {
  it('orders scenes by sort order and falls back to creation order', () => {
    const a = createDefaultScene('scene-a', 'Alpha')
    const b = createDefaultScene('scene-b', 'Beta')
    db.saveScene(a, { workspaceId: 'local' })
    db.saveScene(b, { workspaceId: 'local' })
    const before = db.listScenes('local').map((row) => row.id)
    expect(before.indexOf('scene-a')).toBeLessThan(before.indexOf('scene-b'))
    db.setSceneOrder(['scene-b', 'scene-a'], 'local')
    const after = db
      .listScenes('local')
      .map((row) => row.id)
      .filter((id) => id.startsWith('scene-'))
    expect(after).toEqual(['scene-b', 'scene-a'])
  })

  it('moves one scene and returns the new order', () => {
    const order = db.moveSceneTo('scene-a', 0, 'local')
    expect(order.indexOf('scene-a')).toBeLessThan(order.indexOf('scene-b'))
  })

  it('binds a scene to a part of the day and clears it', () => {
    db.setSceneSlot('morning', 'scene-a', 'local')
    expect(db.listSceneSlots('local').morning).toBe('scene-a')
    db.setSceneSlot('morning', null, 'local')
    expect(db.listSceneSlots('local').morning).toBeNull()
  })

  it('gives each workspace its own slot row, so a write in one leaves the other alone', () => {
    // Since 771 (#7052) the key is `(workspace_id, slot)`: a binding in ws-b is ws-b's own row and
    // cannot reach ws-a's, which is what the guard used to have to refuse.
    db.setSceneSlot('evening', 'scene-a', 'ws-a')
    db.setSceneSlot('evening', 'scene-b', 'ws-b')
    expect(db.listSceneSlots('ws-a').evening).toBe('scene-a')
    expect(db.listSceneSlots('ws-b').evening).toBe('scene-b')
  })

  it('hides a scene in one workspace without hiding it in another', () => {
    expect(db.setSceneHidden('scene-a', true, 'ws-a')).toBe(true)
    expect(db.setSceneHidden('scene-a', false, 'ws-b')).toBe(true)
    expect(db.listHiddenSceneIds('ws-a')).toContain('scene-a')
    expect(db.listHiddenSceneIds('ws-b')).not.toContain('scene-a')
  })

  it('saves the same id into two workspaces as two rows, neither touching the other', () => {
    const doc = createDefaultScene('scene-foreign', 'Foreign')
    expect(db.saveScene(doc, { workspaceId: 'ws-a' }).ok).toBe(true)
    expect(db.saveScene(doc, { workspaceId: 'ws-b' }).ok).toBe(true)
    expect(db.getScene('scene-foreign', 'ws-a')?.workspaceId).toBe('ws-a')
    expect(db.getScene('scene-foreign', 'ws-b')?.workspaceId).toBe('ws-b')
    // A save naming a workspace rewrites only that workspace's row.
    expect(db.saveScene({ ...doc, name: 'Renamed' }, { workspaceId: 'ws-b' }).ok).toBe(true)
    expect(db.getScene('scene-foreign', 'ws-a')?.name).toBe('Foreign')
    expect(db.getScene('scene-foreign', 'ws-b')?.name).toBe('Renamed')
  })

  it('seeds the built-in scenes once per workspace', () => {
    db.ensureBuiltinScenes('ws-seed-a')
    db.ensureBuiltinScenes('ws-seed-b')
    const a = db.listScenes('ws-seed-a').map((row) => row.id)
    const b = db.listScenes('ws-seed-b').map((row) => row.id)
    expect(a.length).toBeGreaterThan(0)
    expect(a).toEqual(b)
    // A second seed of the same workspace adds nothing.
    db.ensureBuiltinScenes('ws-seed-a')
    expect(db.listScenes('ws-seed-a')).toHaveLength(a.length)
  })

  it('throws rather than reading across workspaces when a call names none', () => {
    // 771 made the key `(workspace_id, id)`, so a query without a workspace matches one row per
    // workspace. The repo refuses instead of returning whichever row the planner reached first.
    expect(() => db.listScenes(undefined as unknown as string)).toThrow(/a workspace is required/)
    expect(() => db.getScene('scene-a', undefined as unknown as string)).toThrow(
      /a workspace is required/,
    )
    expect(() => db.listHiddenSceneIds(undefined as unknown as string)).toThrow(
      /a workspace is required/,
    )
    expect(() => db.listSceneSlots(undefined as unknown as string)).toThrow(
      /a workspace is required/,
    )
  })

  it('records when a scene was last opened', () => {
    db.touchScene('scene-a', '2026-12-01T06:00:00.000Z', 'local')
    const row = db.getScene('scene-a', 'local')
    expect(row?.lastUsedAt).toBe('2026-12-01T06:00:00.000Z')
  })
})

describe('mixer presets repo (AMB-103)', () => {
  const channels = [{ sound: 'rain_ambience', volume: 0.4, on: true, seed: 9 }]

  it('saves a preset, lists it and renames it', () => {
    const saved = db.saveMixerPreset({ name: '  Rain  room ', channels, sceneId: 'scene-a' })
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    expect(saved.preset.name).toBe('Rain room')
    expect(db.listMixerPresets()).toHaveLength(1)
    expect(db.renameMixerPreset(saved.preset.id, 'Rain at night').ok).toBe(true)
    expect(db.getMixerPreset(saved.preset.id)?.name).toBe('Rain at night')
  })

  it('refuses an empty name and an empty mix', () => {
    expect(db.saveMixerPreset({ name: '   ', channels })).toEqual({
      ok: false,
      error: 'empty-name',
    })
    expect(db.saveMixerPreset({ name: 'Silence', channels: [] })).toEqual({
      ok: false,
      error: 'no-channels',
    })
  })

  it('updates in place by id and deletes', () => {
    const created = db.saveMixerPreset({ name: 'One', channels })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    const updated = db.saveMixerPreset({
      id: created.preset.id,
      name: 'Two',
      channels: [{ sound: 'waves', volume: 0.5, on: true }],
    })
    expect(updated.ok).toBe(true)
    expect(db.listMixerPresets()).toHaveLength(2)
    expect(db.deleteMixerPreset(created.preset.id)).toBe(true)
    expect(db.deleteMixerPreset(created.preset.id)).toBe(false)
  })
})

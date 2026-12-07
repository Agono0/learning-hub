/**
 * Per-actor preferences (migration 749).
 *
 * The rules this file holds: the table stores the raw string the shell wrote and hands it back
 * unchanged, two actors never see each other's rows, a write over an existing key replaces the row
 * instead of adding one, and a stored value this build no longer accepts is answered with the
 * default rather than an error - an old theme name must not stop the shell from painting.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { actorPreferencesRepo, initDb, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-actorpref-')), 'a.db') })
  setDb(db)
})

describe('the key list', () => {
  it('is the three settings this table holds', () => {
    expect([...actorPreferencesRepo.ACTOR_PREFERENCE_KEYS]).toEqual([
      'theme',
      'hapticsEnabled',
      'sidebarCollapsedGroups',
    ])
  })

  it('refuses a key that is not on it', () => {
    expect(actorPreferencesRepo.isActorPreferenceKey('theme')).toBe(true)
    expect(actorPreferencesRepo.isActorPreferenceKey('sidebar')).toBe(false)
    expect(actorPreferencesRepo.isActorPreferenceKey('')).toBe(false)
  })
})

describe('reading what was never written', () => {
  it('answers nothing, and the caller answers the default', () => {
    expect(actorPreferencesRepo.readActorPreferences('never-set', { db })).toEqual({})
    expect(actorPreferencesRepo.readActorPreference('never-set', 'theme', { db })).toBeUndefined()
    expect(actorPreferencesRepo.actorPreferenceValues('never-set', { db })).toEqual(
      actorPreferencesRepo.ACTOR_PREFERENCE_DEFAULTS,
    )
    expect(actorPreferencesRepo.ACTOR_PREFERENCE_DEFAULTS).toEqual({
      theme: 'dark',
      hapticsEnabled: true,
      sidebarCollapsedGroups: null,
    })
  })
})

describe('writing and reading back', () => {
  it('hands back the raw string that was written', () => {
    actorPreferencesRepo.writeActorPreferences(
      'raw-actor',
      { theme: 'light', hapticsEnabled: 'false' },
      { db },
    )
    expect(actorPreferencesRepo.readActorPreferences('raw-actor', { db })).toEqual({
      theme: 'light',
      hapticsEnabled: 'false',
    })
  })

  it('keeps two actors apart', () => {
    actorPreferencesRepo.writeActorPreferences('actor-a', { theme: 'light' }, { db })
    actorPreferencesRepo.writeActorPreferences('actor-b', { theme: 'system' }, { db })
    expect(actorPreferencesRepo.readActorPreference('actor-a', 'theme', { db })).toBe('light')
    expect(actorPreferencesRepo.readActorPreference('actor-b', 'theme', { db })).toBe('system')
  })

  it('replaces the row for its key rather than adding a second one', () => {
    actorPreferencesRepo.writeActorPreferences('overwrite-actor', { theme: 'light' }, { db })
    actorPreferencesRepo.writeActorPreferences('overwrite-actor', { theme: 'e-ink' }, { db })
    expect(actorPreferencesRepo.readActorPreferences('overwrite-actor', { db })).toEqual({
      theme: 'e-ink',
    })
  })

  it('clears one actor without touching another', () => {
    actorPreferencesRepo.writeActorPreferences('clear-a', { theme: 'light' }, { db })
    actorPreferencesRepo.writeActorPreferences('clear-b', { theme: 'light' }, { db })
    actorPreferencesRepo.clearActorPreferences('clear-a', { db })
    expect(actorPreferencesRepo.readActorPreferences('clear-a', { db })).toEqual({})
    expect(actorPreferencesRepo.readActorPreference('clear-b', 'theme', { db })).toBe('light')
  })
})

describe('the values the shell reads', () => {
  it('accepts only the themes this build paints', () => {
    actorPreferencesRepo.writeActorPreferences('theme-ok', { theme: 'e-ink' }, { db })
    expect(actorPreferencesRepo.actorPreferenceValues('theme-ok', { db }).theme).toBe('e-ink')
    // A theme name from an older build, or a hand-edited row, falls back instead of throwing.
    actorPreferencesRepo.writeActorPreferences('theme-old', { theme: 'neon' }, { db })
    expect(actorPreferencesRepo.actorPreferenceValues('theme-old', { db }).theme).toBe('dark')
  })

  it('reads haptics as the string true and nothing else', () => {
    actorPreferencesRepo.writeActorPreferences('haptics-true', { hapticsEnabled: 'true' }, { db })
    actorPreferencesRepo.writeActorPreferences('haptics-odd', { hapticsEnabled: 'yes' }, { db })
    expect(actorPreferencesRepo.actorPreferenceValues('haptics-true', { db }).hapticsEnabled).toBe(
      true,
    )
    expect(actorPreferencesRepo.actorPreferenceValues('haptics-odd', { db }).hapticsEnabled).toBe(
      false,
    )
  })

  it('parses collapsed groups as an array of strings, and falls back to null otherwise', () => {
    actorPreferencesRepo.writeActorPreferences(
      'groups-ok',
      { sidebarCollapsedGroups: '["notes","cards"]' },
      { db },
    )
    actorPreferencesRepo.writeActorPreferences(
      'groups-object',
      { sidebarCollapsedGroups: '{"a":1}' },
      { db },
    )
    actorPreferencesRepo.writeActorPreferences(
      'groups-mixed',
      { sidebarCollapsedGroups: '["a",1]' },
      { db },
    )
    actorPreferencesRepo.writeActorPreferences(
      'groups-broken',
      { sidebarCollapsedGroups: 'not json' },
      { db },
    )
    expect(
      actorPreferencesRepo.actorPreferenceValues('groups-ok', { db }).sidebarCollapsedGroups,
    ).toEqual(['notes', 'cards'])
    expect(
      actorPreferencesRepo.actorPreferenceValues('groups-object', { db }).sidebarCollapsedGroups,
    ).toBeNull()
    expect(
      actorPreferencesRepo.actorPreferenceValues('groups-mixed', { db }).sidebarCollapsedGroups,
    ).toBeNull()
    expect(
      actorPreferencesRepo.actorPreferenceValues('groups-broken', { db }).sidebarCollapsedGroups,
    ).toBeNull()
  })
})

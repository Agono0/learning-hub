/**
 * Learning HUB — Mixer preset repository (lane A6, spec 08 AMB-103).
 *
 * The core model for mixer presets shipped in
 * `packages/core/src/audio/presets.ts` with no store behind it, so a preset
 * could not survive a reload. This is that store: channels only (sound,
 * volume, on, pan, seed), never the background or the timer, so one preset
 * works in every scene.
 */
import { asc, eq } from 'drizzle-orm'
import type { MixerChannel } from '@learning-hub/core/audio/mixer'
// MixerPresetRow comes from schema.ts rather than being redeclared here: two
// `export *` of the same name from './schema' and './repos' is a TS2308
// ambiguity in the package index.
import { mixerPresets, type MixerPresetRow } from '../schema'
import { getDb, type LearningHubDB } from '../client'

/** Name limits for a saved preset; short enough to read in the sound bar menu. */
export const MIXER_PRESET_NAME_MAX = 60
/** Presets per install. Past this the menu is a list nobody scrolls. */
export const MIXER_PRESET_MAX = 40

/** All presets, oldest first so the menu order is stable across devices. */
export function listMixerPresets(database?: LearningHubDB): MixerPresetRow[] {
  const conn = database ?? getDb()
  return conn.select().from(mixerPresets).orderBy(asc(mixerPresets.createdAt)).all()
}

/** One preset by id, or undefined. */
export function getMixerPreset(id: string, database?: LearningHubDB): MixerPresetRow | undefined {
  const conn = database ?? getDb()
  return conn.select().from(mixerPresets).where(eq(mixerPresets.id, id)).get()
}

export interface SaveMixerPresetInput {
  /** Omitted for a new preset; the repo makes a stable id. */
  id?: string
  name: string
  channels: MixerChannel[]
  /** Scene the preset was captured from, for the "used in" line. */
  sceneId?: string | null
}

/**
 * Creates or updates a preset. The name is trimmed and capped; the channels
 * are copied as given (the core preset model already strips everything that is
 * not a channel). Returns an error string instead of throwing, because the
 * sound bar shows it inline.
 */
export function saveMixerPreset(
  input: SaveMixerPresetInput,
  database?: LearningHubDB,
): { ok: true; preset: MixerPresetRow } | { ok: false; error: string } {
  const name = input.name.replace(/\s+/g, ' ').trim()
  if (!name) return { ok: false, error: 'empty-name' }
  if (name.length > MIXER_PRESET_NAME_MAX) return { ok: false, error: 'name-too-long' }
  if (input.channels.length === 0) return { ok: false, error: 'no-channels' }
  const conn = database ?? getDb()
  const nowIso = new Date().toISOString()
  const id =
    input.id ?? `mixer-${nowIso.replace(/[^0-9]/g, '')}-${Math.random().toString(36).slice(2, 8)}`
  if (!input.id && listMixerPresets(conn).length >= MIXER_PRESET_MAX) {
    return { ok: false, error: 'preset-limit' }
  }
  const channels = input.channels.map((c) => ({
    sound: c.sound,
    volume: c.volume,
    on: c.on,
    ...(c.pan === undefined ? {} : { pan: c.pan }),
    ...(c.seed === undefined ? {} : { seed: c.seed }),
  }))
  const rows = conn
    .insert(mixerPresets)
    .values({
      id,
      name,
      channels,
      sceneId: input.sceneId ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .onConflictDoUpdate({
      target: mixerPresets.id,
      set: { name, channels, sceneId: input.sceneId ?? null, updatedAt: nowIso },
    })
    .returning()
    .all()
  const preset = rows[0]
  if (!preset) return { ok: false, error: 'write-failed' }
  return { ok: true, preset }
}

/** Renames one preset. False when it is gone. */
export function renameMixerPreset(
  id: string,
  name: string,
  database?: LearningHubDB,
): { ok: boolean; error?: string } {
  const trimmed = name.replace(/\s+/g, ' ').trim()
  if (!trimmed) return { ok: false, error: 'empty-name' }
  if (trimmed.length > MIXER_PRESET_NAME_MAX) return { ok: false, error: 'name-too-long' }
  const conn = database ?? getDb()
  const res = conn
    .update(mixerPresets)
    .set({ name: trimmed, updatedAt: new Date().toISOString() })
    .where(eq(mixerPresets.id, id))
    .run()
  return { ok: (res?.changes ?? 0) > 0 }
}

/** Deletes one preset. False when it was already gone. */
export function deleteMixerPreset(id: string, database?: LearningHubDB): boolean {
  const conn = database ?? getDb()
  const res = conn.delete(mixerPresets).where(eq(mixerPresets.id, id)).run()
  return (res?.changes ?? 0) > 0
}

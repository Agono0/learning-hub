/**
 * Widget presets repository (spec 06.06 DSG-506, migration 295).
 *
 * A preset is a widget id plus a config the learner saved. Saves are upserts by `preset_id`, removal
 * archives the row, and the cap keeps the catalog from growing without bound. Validation here is the
 * part that does not need the widget catalogue: a name, a widget id, and a config that is JSON and
 * not larger than a placement's config may be.
 */
import { and, asc, count, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { widgetPresets, type WidgetPresetRow } from '../schema'
import type { Transaction } from '../transaction'

type Db = LearningHubDB | Transaction

/** Rule 1 of DSG-506 with a little room: enough presets to be useful, few enough to stay a list. */
export const MAX_PRESETS = 40
/** A placement's config may not exceed 64 KB (layout-engine schema); a preset carries less. */
export const MAX_PRESET_CONFIG_BYTES = 8 * 1024

export class PresetValidationError extends Error {
  readonly path: string
  constructor(message: string, path = 'config') {
    super(message)
    this.name = 'PresetValidationError'
    this.path = path
  }
}

export class PresetConflictError extends Error {
  readonly status: 404 | 409
  constructor(message: string, status: 404 | 409 = 409) {
    super(message)
    this.name = 'PresetConflictError'
    this.status = status
  }
}

export interface PresetInput {
  presetId: string
  name: string
  widget: string
  config?: Record<string, unknown>
  position?: number
}

const now = () => new Date().toISOString()

function validate(input: PresetInput): void {
  if (!input.presetId?.trim()) throw new PresetValidationError('A preset needs an id.', 'presetId')
  if (!input.name?.trim()) throw new PresetValidationError('Give the preset a name.', 'name')
  if (!input.widget?.trim()) throw new PresetValidationError('Choose a widget.', 'widget')
  const bytes = Buffer.byteLength(JSON.stringify(input.config ?? {}), 'utf8')
  if (bytes > MAX_PRESET_CONFIG_BYTES) {
    throw new PresetValidationError(
      'This configuration is too large to save as a preset.',
      'config',
    )
  }
}

/** The presets the catalog shows, in their saved order. Archived rows stay out. */
export function listPresets(db: Db = getDb()): WidgetPresetRow[] {
  return db
    .select()
    .from(widgetPresets)
    .where(isNull(widgetPresets.archivedAt))
    .orderBy(asc(widgetPresets.position), asc(widgetPresets.createdAt))
    .all()
}

export function getPreset(presetId: string, db: Db = getDb()): WidgetPresetRow | null {
  return db.select().from(widgetPresets).where(eq(widgetPresets.presetId, presetId)).get() ?? null
}

/** Create or update one preset by id; the row keeps its creation time and moves its update time. */
export function savePreset(input: PresetInput, db: Db = getDb()): WidgetPresetRow {
  validate(input)
  const existing = getPreset(input.presetId, db)
  if (existing) {
    db.update(widgetPresets)
      .set({
        name: input.name.trim(),
        widget: input.widget.trim(),
        config: input.config ?? {},
        ...(input.position === undefined ? {} : { position: input.position }),
        updatedAt: now(),
      })
      .where(eq(widgetPresets.presetId, input.presetId))
      .run()
    return getPreset(input.presetId, db)!
  }
  const live = db
    .select({ n: count() })
    .from(widgetPresets)
    .where(isNull(widgetPresets.archivedAt))
    .get()
  if ((live?.n ?? 0) >= MAX_PRESETS) {
    throw new PresetConflictError(`A learner keeps at most ${MAX_PRESETS} presets.`)
  }
  db.insert(widgetPresets)
    .values({
      presetId: input.presetId,
      name: input.name.trim(),
      widget: input.widget.trim(),
      config: input.config ?? {},
      position: input.position ?? 0,
      createdAt: now(),
      updatedAt: now(),
    })
    .run()
  return getPreset(input.presetId, db)!
}

/** Archive a preset: the row stays for sync, the catalog stops showing it. */
export function archivePreset(presetId: string, db: Db = getDb()): void {
  const existing = getPreset(presetId, db)
  if (!existing) throw new PresetConflictError('No such preset.', 404)
  if (existing.archivedAt) return
  db.update(widgetPresets)
    .set({ archivedAt: now(), updatedAt: now() })
    .where(and(eq(widgetPresets.presetId, presetId), isNull(widgetPresets.archivedAt)))
    .run()
}

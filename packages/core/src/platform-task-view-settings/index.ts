/**
 * @file index.ts
 * @description Task-view presentation settings (spec 25, PLAT-974).
 *
 * Pure, no I/O. The shareable half of a view lives in the synced `task_views` table; this store
 * keeps only row presentation toggles on the device (rule 1). Column defaults show estimate,
 * priority, deadline and tags, and hide project (rule 2). `sortBy` and `groupBy` are closed sets
 * (rule 3), settings key per view with `default` for the unsaved list (rule 4), and every read is
 * validated so a corrupt record degrades to defaults (rule 5).
 */
import { z } from 'zod'

export const TASK_VIEW_SETTINGS_KEY_PREFIX = 'lh:task-view-settings:'
export const DEFAULT_TASK_VIEW_KEY = 'default'

export const TASK_VIEW_SORT_KEYS = [
  'manual',
  'due',
  'deadline',
  'priority',
  'estimate',
  'title',
] as const
export const TASK_VIEW_GROUP_KEYS = ['none', 'project', 'tag', 'priority', 'due'] as const

export const taskViewSettingsSchema = z.object({
  showEstimate: z.boolean().default(true),
  showPriority: z.boolean().default(true),
  showDeadline: z.boolean().default(true),
  showTags: z.boolean().default(true),
  showProject: z.boolean().default(false),
  /** `manual` means the stored order ordinal (rule 3). */
  sortBy: z.enum(TASK_VIEW_SORT_KEYS).default('manual'),
  groupBy: z.enum(TASK_VIEW_GROUP_KEYS).default('none'),
})
export type TaskViewSettings = z.infer<typeof taskViewSettingsSchema>

/** The defaults a view without stored settings reads (rules 2, 4). */
export function defaultTaskViewSettings(): TaskViewSettings {
  return taskViewSettingsSchema.parse({})
}

/** The storage key for one view (rule 4). */
export function taskViewSettingsKey(viewKey: string = DEFAULT_TASK_VIEW_KEY): string {
  return `${TASK_VIEW_SETTINGS_KEY_PREFIX}${viewKey}`
}

/** Tolerant read: bad JSON or a wrong shape yields the defaults (rule 5). */
export function parseTaskViewSettings(raw: string | null): TaskViewSettings {
  if (raw === null || raw === '') return defaultTaskViewSettings()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return defaultTaskViewSettings()
  }
  const result = taskViewSettingsSchema.safeParse(parsed)
  return result.success ? result.data : defaultTaskViewSettings()
}

/** Presentation toggles stay on the device; only the view definition syncs (rule 1). */
export function presentationSyncs(): false {
  return false
}

/** `manual` order renders by the stored ordinal, not by any field (rule 3). */
export function manualSortUsesOrdinal(): true {
  return true
}

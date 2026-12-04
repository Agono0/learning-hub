/**
 * Task-view settings (S3-44) — the show/hide/sort/group state per view,
 * device-local (the audit L7a family: `task_views` rows persist the
 * server-shareable half — name/kind/filter/sort/group — while these row
 * presentation toggles stay on the device, like `@/lib/board-views`).
 *
 * Zod-validated at every read: a corrupted record degrades to defaults,
 * never a crash. Keys are per view (`default` for the un-saved list).
 */
import {
  defaultTaskViewSettings,
  parseTaskViewSettings,
  taskViewSettingsKey,
  taskViewSettingsSchema,
  type TaskViewSettings,
} from '@learning-hub/core/platform-task-view-settings/index'

// The schema, the defaults and the key are held once, in core (spec 25), and re-exported here.
export { defaultTaskViewSettings, taskViewSettingsSchema }
export type { TaskViewSettings }

/** Load one view's settings (defaults off-storage / corrupted). */
export function loadTaskViewSettings(viewKey: string): TaskViewSettings {
  if (typeof window === 'undefined') return defaultTaskViewSettings()
  try {
    return parseTaskViewSettings(window.localStorage.getItem(taskViewSettingsKey(viewKey)))
  } catch {
    return defaultTaskViewSettings()
  }
}

/** Persist one view's settings (silent on storage errors). */
export function saveTaskViewSettings(viewKey: string, settings: TaskViewSettings): void {
  if (typeof window === 'undefined') return
  const valid = taskViewSettingsSchema.parse(settings)
  try {
    window.localStorage.setItem(taskViewSettingsKey(viewKey), JSON.stringify(valid))
  } catch {
    // private mode / quota — settings stay session-local
  }
}

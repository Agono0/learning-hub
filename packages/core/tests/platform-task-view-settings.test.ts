import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TASK_VIEW_KEY,
  TASK_VIEW_GROUP_KEYS,
  TASK_VIEW_SETTINGS_KEY_PREFIX,
  TASK_VIEW_SORT_KEYS,
  defaultTaskViewSettings,
  manualSortUsesOrdinal,
  parseTaskViewSettings,
  presentationSyncs,
  taskViewSettingsKey,
} from '../src/platform-task-view-settings'

describe('task-view settings (PLAT-974)', () => {
  it('defaults to the documented columns and keeps presentation on the device (rules 1-2)', () => {
    const defaults = defaultTaskViewSettings()
    expect(defaults).toEqual({
      showEstimate: true,
      showPriority: true,
      showDeadline: true,
      showTags: true,
      showProject: false,
      sortBy: 'manual',
      groupBy: 'none',
    })
    expect(presentationSyncs()).toBe(false)
  })

  it('closes the sort and group sets (rule 3)', () => {
    expect(TASK_VIEW_SORT_KEYS).toEqual([
      'manual',
      'due',
      'deadline',
      'priority',
      'estimate',
      'title',
    ])
    expect(TASK_VIEW_GROUP_KEYS).toEqual(['none', 'project', 'tag', 'priority', 'due'])
    expect(manualSortUsesOrdinal()).toBe(true)
  })

  it('keys settings per view with default for the unsaved list (rule 4)', () => {
    expect(TASK_VIEW_SETTINGS_KEY_PREFIX).toBe('lh:task-view-settings:')
    expect(DEFAULT_TASK_VIEW_KEY).toBe('default')
    expect(taskViewSettingsKey()).toBe('lh:task-view-settings:default')
    expect(taskViewSettingsKey('view-9')).toBe('lh:task-view-settings:view-9')
  })

  it('degrades a corrupt record to defaults (rule 5, acceptance 2)', () => {
    expect(parseTaskViewSettings(null)).toEqual(defaultTaskViewSettings())
    expect(parseTaskViewSettings('{oops')).toEqual(defaultTaskViewSettings())
    expect(parseTaskViewSettings('{"sortBy":"random"}')).toEqual(defaultTaskViewSettings())
    expect(parseTaskViewSettings('{"showProject":true,"sortBy":"due"}')).toEqual({
      ...defaultTaskViewSettings(),
      showProject: true,
      sortBy: 'due',
    })
  })
})

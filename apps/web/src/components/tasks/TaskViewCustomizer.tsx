'use client'

/**
 * Task-view customizer (S3-44) — the per-view show/hide/sort/group panel.
 * Controlled by the parent, which owns the settings and persists them through
 * `@/lib/task-view-settings`. Saving a NAMED view is not this panel's job: it
 * used to collect a name, call `onSaveView`, and print "Saved" while the only
 * caller closed the sheet without storing anything (S3-17). The persisted
 * views now live in {@link SavedViewsList}, which lists, applies and deletes
 * the rows `POST /api/tasks-views` writes.
 */
import React from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { SelectField, Toggle } from '@/ui'
import type { TaskViewSettings } from '@/lib/task-view-settings'
import { useTasksText } from './use-tasks-text'
import { GlassPanel } from '@/components/ui/glass-panel'

/** The show/hide keys the panel renders (stable order for the rows). */
const SHOW_KEYS = [
  { key: 'showEstimate', label: 'taskspanels.cust-show-estimate' },
  { key: 'showPriority', label: 'taskspanels.cust-show-priority' },
  { key: 'showDeadline', label: 'taskspanels.cust-show-deadline' },
  { key: 'showTags', label: 'taskspanels.cust-show-tags' },
  { key: 'showProject', label: 'taskspanels.cust-show-project' },
] as const satisfies ReadonlyArray<{ key: keyof TaskViewSettings; label: string }>

export interface TaskViewCustomizerProps {
  /** The view's display name (used in labels + the default save name). */
  viewName: string
  settings: TaskViewSettings
  onSettingsChange: (next: TaskViewSettings) => void
}

export function TaskViewCustomizer({
  viewName,
  settings,
  onSettingsChange,
}: TaskViewCustomizerProps) {
  const { t } = useTasksText()

  const patch = (partial: Partial<TaskViewSettings>) => {
    onSettingsChange({ ...settings, ...partial })
  }

  return (
    <GlassPanel radius={18} className="space-y-3 p-4">
      <p className="label flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-indigo-400" />{' '}
        {t('taskspanels.cust-title', { name: viewName })}
      </p>

      {/* Show/hide columns (S3-44). */}
      <div className="grid gap-2 sm:grid-cols-2">
        {SHOW_KEYS.map(({ key, label }) => (
          <Toggle
            key={key}
            label={t(label)}
            checked={settings[key] === true}
            onChange={(next) => patch({ [key]: next } as Partial<TaskViewSettings>)}
          />
        ))}
      </div>

      {/* Sort + group (S3-44). */}
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t('taskspanels.cust-sort')}
          value={settings.sortBy}
          onChange={(e) => patch({ sortBy: e.target.value as TaskViewSettings['sortBy'] })}
        >
          <option value="manual">{t('taskspanels.sort-manual')}</option>
          <option value="due">{t('taskspanels.sort-due')}</option>
          <option value="deadline">{t('taskspanels.sort-deadline')}</option>
          <option value="priority">{t('taskspanels.sort-priority')}</option>
          <option value="estimate">{t('taskspanels.sort-estimate')}</option>
          <option value="title">{t('taskspanels.sort-title')}</option>
        </SelectField>
        <SelectField
          label={t('taskspanels.cust-group')}
          value={settings.groupBy}
          onChange={(e) => patch({ groupBy: e.target.value as TaskViewSettings['groupBy'] })}
        >
          <option value="none">{t('taskspanels.group-none')}</option>
          <option value="project">{t('taskspanels.group-project')}</option>
          <option value="tag">{t('taskspanels.group-tag')}</option>
          <option value="priority">{t('taskspanels.group-priority')}</option>
          <option value="due">{t('taskspanels.group-due')}</option>
        </SelectField>
      </div>
    </GlassPanel>
  )
}

export default TaskViewCustomizer

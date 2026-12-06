'use client'

/**
 * Task-view customizer (S3-44) — the per-view show/hide/sort/group panel.
 * Controlled by the parent (which owns the settings + persistence via
 * `@/lib/task-view-settings`); "Save as view" hands the CURRENT settings
 * plus the parent's filter to {@link TaskViewCustomizerProps.onSaveView}
 * (the default wiring POSTs /api/tasks-views — S3-17's persisted rows).
 *
 * One primary action per state: the save flow opens on demand and is the
 * only prominent control; the toggles are quiet settings.
 */
import React, { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Button, SelectField, TextField, Toggle } from '@/ui'
import type { TaskViewSettings } from '@/lib/task-view-settings'
import { useTasksText } from './use-tasks-text'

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
  /** Persist a named view; receives the filter the parent captured. */
  onSaveView: (name: string, settings: TaskViewSettings, filter: Record<string, unknown>) => void
  /** The current list filter (rule chips) captured into the saved view. */
  filter: Record<string, unknown>
}

export function TaskViewCustomizer({
  viewName,
  settings,
  onSettingsChange,
  onSaveView,
  filter,
}: TaskViewCustomizerProps) {
  const { t } = useTasksText()
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [saved, setSaved] = useState(false)

  const patch = (partial: Partial<TaskViewSettings>) => {
    onSettingsChange({ ...settings, ...partial })
    setSaved(false)
  }

  return (
    <div className="panel space-y-3">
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

      {/* Save as view (S3-44/S3-85) — opens on demand, confirms in place. */}
      <div className="space-y-2">
        {saveOpen ? (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[200px] flex-1">
              <TextField
                label={t('taskspanels.view-name')}
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder={t('taskspanels.view-copy', { name: viewName })}
                aria-label={t('taskspanels.view-name-aria')}
              />
            </div>
            <Button
              variant="primary"
              className="text-xs"
              disabled={saveName.trim().length === 0}
              onClick={() => {
                onSaveView(saveName.trim(), settings, filter)
                setSaved(true)
                setSaveOpen(false)
                setSaveName('')
              }}
            >
              {t('taskspanels.view-save')}
            </Button>
            <Button
              variant="ghost"
              className="text-xs"
              onClick={() => {
                setSaveOpen(false)
                setSaveName('')
              }}
            >
              {t('taskspanels.view-cancel')}
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Button variant="secondary" className="text-xs" onClick={() => setSaveOpen(true)}>
              {t('taskspanels.view-save-as')}
            </Button>
            {saved && (
              <span className="text-xs text-status-success-text" role="status">
                {t('taskspanels.view-saved')}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default TaskViewCustomizer

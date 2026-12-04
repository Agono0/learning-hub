'use client'
import React from 'react'
import {
  missingRequiredFilter,
  type DatabaseState,
  type DatabaseView,
  type ViewConfig,
} from '@learning-hub/core/databases/index'
import { DatabasePresentationSettings } from './DatabasePresentationSettings'
import { DatabaseFilterBuilder } from './DatabaseFilterBuilder'
import { DatabaseSortEditor } from './DatabaseSortEditor'
import { DatabasePropertyVisibility } from './DatabasePropertyVisibility'
import { useRelationChoices } from './useRelationChoices'
import './databases-lane-catalogs'
type Translate = (key: string, vars?: Record<string, string | number>) => string
const control =
  'min-h-11 min-w-0 rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
export function DatabaseViewSettings({
  state,
  view,
  config,
  modified,
  conflict,
  busy,
  onChange,
  onSave,
  onReset,
  t,
}: {
  state: DatabaseState
  view: DatabaseView
  config: ViewConfig
  modified: boolean
  conflict: boolean
  busy: boolean
  onChange: (config: ViewConfig) => void
  onSave: () => void
  onReset: () => void
  t: Translate
}) {
  // The filter builder names a related row by title, so it reads the same live rows the cell
  // picker does instead of asking for a row id (DBS-121).
  const relationChoices = useRelationChoices(state)
  // The database provides the "missing required values" preset (DBS-464 rule 3); it is a normal
  // filter once applied, so the user can edit or clear it like any other.
  const incomplete = missingRequiredFilter(state.properties)
  return (
    <details className="my-4 min-w-0 rounded-xl border border-neutral-300 p-3 dark:border-neutral-600">
      <summary className="min-h-11 cursor-pointer py-2 font-medium">
        {t('database.views.settings')}
        {modified ? ' •' : ''}
      </summary>
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <legend className="sr-only">{t('database.views.settings')}</legend>
        {modified && (
          <div role="status" className="rounded-lg border border-amber-400 p-3 text-sm">
            <p>{t('database.views.modified')}</p>
            {conflict && <p className="mt-2">{t('database.views.conflict')}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={control} onClick={onSave}>
                {t('database.views.save')}
              </button>
              <button type="button" className={control} onClick={onReset}>
                {t('database.views.reset')}
              </button>
            </div>
            {conflict && (
              <details className="mt-2">
                <summary className="min-h-11 cursor-pointer py-2">
                  {t('database.views.compare')}
                </summary>
                <h3>{t('database.views.saved')}</h3>
                <pre className="max-h-48 overflow-auto text-xs" dir="ltr">
                  {JSON.stringify(view.config, null, 2)}
                </pre>
                <h3>{t('database.views.draft')}</h3>
                <pre className="max-h-48 overflow-auto text-xs" dir="ltr">
                  {JSON.stringify(config, null, 2)}
                </pre>
              </details>
            )}
          </div>
        )}
        {incomplete && (
          <button
            type="button"
            className={control}
            onClick={() => onChange({ ...config, filter: incomplete })}
          >
            {t('database.views.missingRequiredPreset')}
          </button>
        )}
        <DatabaseFilterBuilder
          state={state}
          filter={config.filter}
          t={t}
          relationChoices={relationChoices}
          onChange={(filter) => onChange({ ...config, filter })}
        />
        <DatabaseSortEditor
          properties={state.properties}
          config={config}
          t={t}
          onChange={onChange}
        />
        <DatabasePresentationSettings
          state={state}
          view={view}
          config={config}
          onChange={onChange}
          t={t}
        />
        <DatabasePropertyVisibility
          layout={view.layout}
          properties={state.properties}
          config={config}
          t={t}
          onChange={onChange}
        />
        {view.layout === 'timeline' && (
          <p className="text-xs">{t('database.timeline.draftNote')}</p>
        )}
        {view.layout === 'chart' && <p className="text-xs">{t('database.chart.draftNote')}</p>}
        {view.layout === 'calendar' && (
          <p className="text-xs">{t('database.calendar.draftNote')}</p>
        )}
        <label className="grid gap-1">
          {t('database.views.group')}
          <select
            aria-label={t('database.views.group')}
            className={control}
            value={config.groupBy ?? ''}
            onChange={(e) => onChange({ ...config, groupBy: e.target.value || null })}
          >
            <option value="" disabled={view.layout === 'board'}>
              {t('database.views.none')}
            </option>
            {state.properties
              .filter(
                (p) =>
                  p.deletedAt === null &&
                  ['select', 'multi_select', 'checkbox', 'text', 'title', 'date'].includes(p.type),
              )
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
      </fieldset>
    </details>
  )
}

'use client'

/**
 * A widget's settings panel, drawn from its own schema (DSG-600..DSG-603). One row per field in
 * declaration order, the control chosen from the field's type, sections as headings and one
 * advanced group that starts closed. A value outside its bounds is said in one line rather than
 * written, and a field that has left its default offers a reset arrow.
 */
import React, { useMemo, useState } from 'react'
import { ChevronDown, RotateCcw } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  isChangedFromDefault,
  resetValue,
  settingGroups,
  validateSetting,
  type SettingField,
  type SettingFieldSpec,
} from '@learning-hub/core/designer/forms'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'

export function SettingsForm({
  schema,
  value,
  onChange,
  onReset,
}: {
  schema: readonly SettingFieldSpec[]
  value: Record<string, unknown>
  onChange: (key: string, next: unknown) => void
  onReset?: (key: string, next: unknown) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [openAdvanced, setOpenAdvanced] = useState(false)
  const groups = useMemo(() => settingGroups(schema), [schema])
  return (
    <section dir={dir} className="panel w-full rounded-2xl p-3 sm:p-4">
      {groups.map((group, index) => {
        const collapsed = group.advanced && !openAdvanced
        return (
          <div key={`${group.section ?? 'plain'}-${index}`} className={index > 0 ? 'mt-3' : ''}>
            {group.advanced ? (
              <button
                type="button"
                aria-expanded={openAdvanced}
                onClick={() => setOpenAdvanced((open) => !open)}
                className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-sm font-medium text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
              >
                {t('designer.settings.advanced')}
                <ChevronDown
                  aria-hidden
                  className={cx('h-4 w-4 transition-transform', !collapsed && 'rotate-180')}
                />
              </button>
            ) : (
              group.section && (
                <h3 className="px-2 py-1 text-xs font-medium tracking-wide text-tertiary uppercase">
                  {group.section}
                </h3>
              )
            )}
            {!collapsed && (
              <div className="flex flex-col">
                {group.fields.map((row) => (
                  <SettingRow
                    key={row.spec.key}
                    row={row}
                    value={value[row.spec.key]}
                    onChange={onChange}
                    onReset={onReset}
                    t={t}
                  />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </section>
  )
}

function SettingRow({
  row,
  value,
  onChange,
  onReset,
  t,
}: {
  row: SettingField
  value: unknown
  onChange: (key: string, next: unknown) => void
  onReset?: (key: string, next: unknown) => void
  t: ReturnType<typeof createTranslator>['t']
}) {
  const [said, setSaid] = useState(false)
  const spec = row.spec
  const send = (next: unknown) => {
    const check = validateSetting(spec, next)
    setSaid(!check.ok)
    if (check.ok) onChange(spec.key, check.value)
  }
  const changed = isChangedFromDefault(spec, value)
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-neutral-900/[0.03] dark:hover:bg-white/[0.04]">
      <label
        htmlFor={`setting-${spec.key}`}
        className="min-w-0 flex-1 text-sm text-body"
        title={spec.help ? t(spec.help) : undefined}
      >
        {t(spec.label)}
      </label>
      <Control id={`setting-${spec.key}`} row={row} value={value} send={send} t={t} />
      {changed && (
        <button
          type="button"
          aria-label={t('designer.settings.reset')}
          onClick={() => onReset?.(spec.key, resetValue(spec))}
          className="grid h-9 w-9 place-items-center rounded-xl text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
        </button>
      )}
      {said && (
        <p role="alert" className="w-full text-xs text-danger-text">
          {t('designer.settings.invalid')}
        </p>
      )}
    </div>
  )
}

function Control({
  id,
  row,
  value,
  send,
  t,
}: {
  id: string
  row: SettingField
  value: unknown
  send: (next: unknown) => void
  t: ReturnType<typeof createTranslator>['t']
}) {
  const spec = row.spec
  const shared =
    'min-w-0 rounded-xl px-2 py-1.5 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-(--ac-mid)'
  if (row.control === 'switch')
    return (
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={value === true}
        onClick={() => send(value !== true)}
        className={cx(
          'h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
          value === true ? 'bg-(--ac-mid)' : 'bg-neutral-300 dark:bg-(--hub-border)',
        )}
      >
        <span
          aria-hidden
          className={cx(
            'block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200',
            value === true ? 'translate-x-5.5' : 'translate-x-0.5',
          )}
        />
      </button>
    )
  if (row.control === 'select')
    return (
      <select
        id={id}
        value={typeof value === 'string' ? value : ''}
        onChange={(event) => send(event.target.value)}
        className={cx(shared, 'max-w-40 bg-neutral-900/5 dark:bg-white/10')}
      >
        {(spec.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.label)}
          </option>
        ))}
      </select>
    )
  if (row.control === 'stepper')
    return (
      <input
        id={id}
        type="number"
        value={typeof value === 'number' ? value : 0}
        min={spec.min}
        max={spec.max}
        step={spec.step ?? 1}
        onChange={(event) => send(Number(event.target.value))}
        className={cx(shared, 'w-24 bg-neutral-900/5 text-end dark:bg-white/10')}
      />
    )
  if (row.control === 'date')
    return (
      <input
        id={id}
        type="date"
        value={typeof value === 'string' ? value : ''}
        onChange={(event) => send(event.target.value)}
        className={cx(shared, 'bg-neutral-900/5 dark:bg-white/10')}
      />
    )
  if (row.control === 'token')
    return (
      <input
        id={id}
        type="text"
        value={typeof value === 'string' ? value : ''}
        aria-label={t('designer.settings.token')}
        onChange={(event) => send(event.target.value)}
        className={cx(shared, 'w-32 bg-neutral-900/5 font-mono text-xs dark:bg-white/10')}
      />
    )
  return (
    <input
      id={id}
      type="text"
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => send(event.target.value)}
      className={cx(shared, 'w-40 bg-neutral-900/5 dark:bg-white/10')}
    />
  )
}

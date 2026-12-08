'use client'

/**
 * A widget's settings panel, drawn from its own schema (DSG-600..DSG-603).
 *
 * One row per field in declaration order, the control chosen from the field's type, sections as
 * headings and one advanced group that starts closed. A value that does not fit its field is said
 * under that field with the sentence its code carries (DSG-602), a save with any problem is
 * blocked and carries the count, and the person's typed value is never cleared. A field that has
 * left its default offers a reset arrow.
 */
import React, { useMemo, useRef, useState } from 'react'
import { ChevronDown, RotateCcw } from 'lucide-react'
import { type createTranslator } from '@learning-hub/core/i18n/index'
import {
  isChangedFromDefault,
  resetValue,
  settingGroups,
  type SettingField,
  type SettingFieldSpec,
} from '@learning-hub/core/designer/forms'
import {
  saveBlockedReason,
  validateSettings,
  type SettingError,
} from '@learning-hub/core/designer/validation'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import './designer-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

export function SettingsForm({
  schema,
  value,
  onChange,
  onReset,
  onSave,
  bare = false,
}: {
  schema: readonly SettingFieldSpec[]
  value: Record<string, unknown>
  onChange: (key: string, next: unknown) => void
  onReset?: (key: string, next: unknown) => void
  onSave?: () => void
  /** Inside a panel that already draws the surface, the form skips its own card. */
  bare?: boolean
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [openAdvanced, setOpenAdvanced] = useState(false)
  const [afterSave, setAfterSave] = useState(false)
  const formRef = useRef<HTMLElement>(null)
  const groups = useMemo(() => settingGroups(schema), [schema])
  const report = useMemo(() => validateSettings(schema, value), [schema, value])
  const blocked = saveBlockedReason(report)

  const focusFirst = () => {
    const path = report.firstPath
    if (!path) return
    const control = formRef.current?.querySelector<HTMLElement>(`#setting-${cssId(path)}`)
    control?.focus()
  }
  const save = () => {
    setAfterSave(true)
    if (report.blocked) {
      focusFirst()
      return
    }
    onSave?.()
  }

  return (
    <section
      ref={formRef}
      dir={dir}
      className={cx('w-full', bare ? '' : 'panel rounded-2xl p-3 sm:p-4')}
    >
      {afterSave && blocked && (
        <p
          role="alert"
          className="mb-2 rounded-xl bg-danger-soft px-3 py-2 text-xs text-danger-text"
        >
          {t(blocked.key, { count: blocked.count })}
        </p>
      )}
      {groups.map((group, index) => {
        const collapsed = group.advanced && !openAdvanced
        return (
          <div key={`${group.section ?? 'plain'}-${index}`} className={index > 0 ? 'mt-3' : ''}>
            {group.advanced ? (
              <button
                type="button"
                aria-expanded={openAdvanced}
                onClick={() => setOpenAdvanced((open) => !open)}
                className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-sm font-medium text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5 [@media(pointer:coarse)]:min-h-11"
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
                  {t(group.section)}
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
                    error={report.errors.find((found) => found.path === row.spec.key)}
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
      {onSave && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={save}
            aria-disabled={report.blocked}
            aria-describedby={blocked ? 'settings-blocked-reason' : undefined}
            className={cx(
              'rounded-xl px-3 py-1.5 text-sm font-medium',
              report.blocked
                ? 'cursor-not-allowed bg-neutral-900/5 text-tertiary dark:bg-white/10'
                : 'bg-(--ac-mid) text-white hover:brightness-105',
            )}
          >
            {t('designer.settings.save')}
          </button>
          {blocked && (
            <span id="settings-blocked-reason" className="sr-only">
              {t(blocked.key, { count: blocked.count })}
            </span>
          )}
        </div>
      )}
    </section>
  )
}

function cssId(path: string): string {
  return path.replace(/[^a-zA-Z0-9_-]/g, '-')
}

function SettingRow({
  row,
  value,
  error,
  onChange,
  onReset,
  t,
}: {
  row: SettingField
  value: unknown
  error?: SettingError
  onChange: (key: string, next: unknown) => void
  onReset?: (key: string, next: unknown) => void
  t: ReturnType<typeof createTranslator>['t']
}) {
  // Rule 1: a field speaks up on blur, and on every change after its first error.
  const [touched, setTouched] = useState(false)
  const [typed, setTyped] = useState(false)
  const spec = row.spec
  const id = `setting-${cssId(spec.key)}`
  const describedBy = error ? `${id}-error` : undefined
  // A problem this field did not cause (a reversed range, a server refusal) is said at once:
  // the person never typed here, so waiting for a touch would hide it.
  const imposed =
    error !== undefined &&
    (error.code === 'setting.minAboveMax' ||
      error.code === 'setting.dateRangeReversed' ||
      error.code === 'setting.server')
  const showing = error && (touched || typed || imposed) ? error : undefined
  const send = (next: unknown) => {
    if (!typed) setTyped(true)
    onChange(spec.key, next)
  }
  const changed = isChangedFromDefault(spec, value)
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-neutral-900/[0.03] dark:hover:bg-white/[0.04]">
      <label
        htmlFor={id}
        className="min-w-0 flex-1 text-sm text-body"
        title={spec.help ? t(spec.help) : undefined}
      >
        {t(spec.label)}
      </label>
      <Control
        id={id}
        row={row}
        value={value}
        send={send}
        describedBy={describedBy}
        invalid={showing !== undefined}
        onBlur={() => setTouched(true)}
        t={t}
      />
      {changed && (
        <button
          type="button"
          aria-label={t('designer.settings.reset')}
          onClick={() => onReset?.(spec.key, resetValue(spec))}
          className="grid h-9 w-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 place-items-center rounded-xl text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
        </button>
      )}
      {showing && (
        <p id={`${id}-error`} role="alert" className="w-full text-xs text-danger-text">
          {t(showing.messageKey, paramsFor(showing))}
        </p>
      )}
    </div>
  )
}

/**
 * The message params as they are. A number stays a number: the translator prints it with the
 * stored numerals preference, and a plural block can select on it. `String(value)` here printed
 * Latin digits beside Arabic ones and would have thrown on any plural placeholder.
 */
function paramsFor(found: SettingError): Record<string, string | number> {
  return { ...found.params }
}

function Control({
  id,
  row,
  value,
  send,
  describedBy,
  invalid,
  onBlur,
  t,
}: {
  id: string
  row: SettingField
  value: unknown
  send: (next: unknown) => void
  describedBy?: string
  invalid: boolean
  onBlur: () => void
  t: ReturnType<typeof createTranslator>['t']
}) {
  const spec = row.spec
  const shared = cx(
    'min-w-0 rounded-xl px-2 py-1.5 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-(--ac-mid)',
    invalid && 'ring-1 ring-danger-text',
  )
  const a11y = { 'aria-describedby': describedBy, 'aria-invalid': invalid || undefined }
  if (row.control === 'switch')
    return (
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={value === true}
        {...a11y}
        onClick={() => send(value !== true)}
        className="grid h-6 w-11 shrink-0 [@media(pointer:coarse)]:min-h-11 place-items-center"
      >
        <span
          aria-hidden
          className={cx(
            'flex h-6 w-11 items-center rounded-full transition-colors duration-200',
            value === true ? 'bg-(--ac-mid)' : 'bg-neutral-300 dark:bg-(--hub-border)',
            invalid && 'ring-1 ring-danger-text',
          )}
        >
          <span
            className={cx(
              'block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200',
              value === true
                ? 'translate-x-5.5 rtl:-translate-x-5.5'
                : 'translate-x-0.5 rtl:-translate-x-0.5',
            )}
          />
        </span>
      </button>
    )
  if (row.control === 'select')
    return (
      <select
        id={id}
        value={typeof value === 'string' ? value : ''}
        {...a11y}
        onBlur={onBlur}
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
        {...a11y}
        onBlur={onBlur}
        onChange={(event) => send(Number(event.target.value))}
        className={cx(shared, 'w-24 bg-neutral-900/5 pe-6 text-end dark:bg-white/10')}
      />
    )
  if (row.control === 'date')
    return (
      <TemporalInput
        id={id}
        type="date"
        value={typeof value === 'string' ? value : ''}
        {...a11y}
        onBlur={onBlur}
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
        {...a11y}
        onBlur={onBlur}
        onChange={(event) => send(event.target.value)}
        className={cx(shared, 'w-32 bg-neutral-900/5 font-mono text-xs dark:bg-white/10')}
      />
    )
  return (
    <input
      id={id}
      type="text"
      value={typeof value === 'string' ? value : ''}
      {...a11y}
      onBlur={onBlur}
      onChange={(event) => send(event.target.value)}
      className={cx(shared, 'w-40 bg-neutral-900/5 dark:bg-white/10')}
    />
  )
}

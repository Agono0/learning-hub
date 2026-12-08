'use client'
import React, { useState } from 'react'
import {
  defaultFormPresentation,
  validateRules,
  type CellValue,
  type DatabaseProperty,
  type DatabaseState,
  type DatabaseView,
} from '@learning-hub/core/databases/index'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

/** Properties a form can ask for; computed and system types are never writable (DBS-048). */
function writable(property: DatabaseProperty): boolean {
  return (
    property.deletedAt === null &&
    ![
      'formula',
      'rollup',
      'created_time',
      'edited_time',
      'relation',
      'unique_id',
      'auto_number',
    ].includes(property.type)
  )
}

/**
 * The form layout (DBS-048, DBS-295 to DBS-297): the configured fields in order, required
 * markers, per-field errors on submit, and a thank-you state. It writes through the same row
 * route as the grid, so validation and permissions stay in one place.
 */
export function DatabaseForm({
  database,
  view,
  submit,
}: {
  database: DatabaseState
  view: DatabaseView
  submit: (title: string, values: Record<string, CellValue>) => Promise<void>
}) {
  const locale = useStoredSetting<string>('language.locale'),
    { t } = useAppTranslator(locale),
    settings = view.config.form ?? defaultFormPresentation(database),
    title = database.properties.find((p) => p.type === 'title' && p.deletedAt === null)!,
    fields = (
      settings.fieldPropertyIds.length
        ? settings.fieldPropertyIds
            .map((id) => database.properties.find((p) => p.id === id && p.deletedAt === null))
            .filter((p): p is DatabaseProperty => !!p)
        : database.properties.filter(writable)
    ).filter(writable),
    [name, setName] = useState(''),
    [values, setValues] = useState<Record<string, CellValue>>({}),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false)
  const label = (property: DatabaseProperty) => settings.labels[property.id] ?? property.name
  const required = (property: DatabaseProperty) =>
    property.type === 'title' || settings.requiredPropertyIds.includes(property.id)
  function set(propertyId: string, value: CellValue) {
    setValues((current) => ({ ...current, [propertyId]: value }))
    setErrors((current) => {
      if (!current[propertyId]) return current
      const next = { ...current }
      delete next[propertyId]
      return next
    })
  }
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (!name.trim()) found[title.id] = t('database.views.formRequired')
    for (const p of fields)
      if (required(p)) {
        const value = values[p.id]
        const empty =
          value === undefined ||
          value === null ||
          value === '' ||
          (Array.isArray(value) && value.length === 0)
        if (empty) found[p.id] = t('database.views.formRequired')
      }
    for (const p of fields) {
      try {
        for (const violation of validateRules(p, values[p.id] ?? null, locale))
          if (!found[p.id]) found[p.id] = violation.message
      } catch {
        if (!found[p.id]) found[p.id] = t('database.views.invalid')
      }
    }
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      await submit(name.trim(), values)
      setSent(true)
      setName('')
      setValues({})
    } finally {
      setBusy(false)
    }
  }
  if (sent)
    return (
      <p role="status" className="text-sm">
        {settings.thankYou || t('database.views.formThankYou')}
      </p>
    )
  const control =
    'min-h-11 w-full rounded border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-neutral-600'
  return (
    <form
      aria-label={t('database.views.form')}
      className="min-w-0 max-w-xl space-y-4"
      onSubmit={onSubmit}
    >
      <label className="grid min-w-0 gap-1">
        <span dir="auto">
          {label(title)}
          <span aria-hidden> *</span>
        </span>
        <input
          className={control}
          dir="auto"
          value={name}
          aria-invalid={!!errors[title.id]}
          onChange={(e) => {
            setName(e.target.value)
            setErrors((current) => {
              if (!current[title.id]) return current
              const next = { ...current }
              delete next[title.id]
              return next
            })
          }}
        />
        {errors[title.id] && (
          <span role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {errors[title.id]}
          </span>
        )}
      </label>
      {fields.map((p) => (
        <label key={p.id} className="grid min-w-0 gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <span dir="auto">
            {label(p)}
            {required(p) && <span aria-hidden> *</span>}
          </span>
          {p.type === 'checkbox' ? (
            <input
              type="checkbox"
              className="min-h-11"
              checked={values[p.id] === true}
              onChange={(e) => set(p.id, e.target.checked)}
            />
          ) : p.type === 'select' ? (
            <select
              className={control}
              value={typeof values[p.id] === 'string' ? (values[p.id] as string) : ''}
              onChange={(e) => set(p.id, e.target.value || null)}
            >
              <option value="">{t('database.views.none')}</option>
              {(p.config.options ?? []).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : p.type === 'date' ? (
            <TemporalInput
              type="date"
              className={control}
              value={
                values[p.id] && typeof values[p.id] === 'object'
                  ? String((values[p.id] as { start?: string }).start ?? '')
                  : ''
              }
              onChange={(e) =>
                set(p.id, e.target.value ? { start: e.target.value, hasTime: false } : null)
              }
            />
          ) : p.type === 'number' ? (
            <input
              type="number"
              className={control}
              value={typeof values[p.id] === 'number' ? (values[p.id] as number) : ''}
              onChange={(e) => set(p.id, e.target.value === '' ? null : Number(e.target.value))}
            />
          ) : (
            <input
              className={control}
              dir="auto"
              value={typeof values[p.id] === 'string' ? (values[p.id] as string) : ''}
              onChange={(e) => set(p.id, e.target.value)}
            />
          )}
          {errors[p.id] && (
            <span role="alert" className="text-sm text-rose-700 dark:text-rose-300">
              {errors[p.id]}
            </span>
          )}
        </label>
      ))}
      <button className={control} type="submit" disabled={busy}>
        {t('database.views.formSubmit')}
      </button>
    </form>
  )
}

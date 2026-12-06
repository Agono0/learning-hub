'use client'

/**
 * The two row shapes the settings page draws (SET-029 to SET-031): a label, the control, then the
 * hint; and the same row with a switch at the end and its state word in a column of its own.
 *
 * These are presentational only. Each section keeps its own thin wrapper that writes the id it was
 * given, so the id and the writer stay in the same file where the wiring ratchet can see them.
 */
import React, { useEffect, useState } from 'react'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { parseWholeNumber } from '@learning-hub/core/settings/study-defaults'
import { Toggle } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { SettingRowMeta, useParentValue } from '@/components/settings/SettingRowMeta'

export type T = (key: string, params?: Record<string, string | number>) => string

/**
 * A whole number that checks its range before it saves and says what is wrong in words. The write
 * comes from the section, so the id and its writer stay in the file that names them.
 */
export function WholeNumberRow({
  id,
  t,
  locale,
  onWrite,
}: {
  id: string
  t: T
  locale: string
  onWrite: (value: number) => boolean
}) {
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  const value = useStoredSetting<number>(id)
  // Read as a value rather than through currentNumerals(), so a change to the preference is a real
  // dependency of the effect that writes the field, not a read the effect cannot see.
  const numerals = useStoredSetting<string>('language.numerals')
  const fmt = (n: number) => formatNumber(n, locale, { useGrouping: false }, numerals)
  // Which keypad a number field asks for (settings > appearance). Whole numbers ask for the
  // numeric pad unless the person said their numbers carry decimals.
  const keypad = useStoredSetting<string>('appearance.numeric-keypad-type')
  const [text, setText] = useState(fmt(value))
  const [bad, setBad] = useState(false)
  useEffect(() => {
    setText(formatNumber(value, locale, { useGrouping: false }, numerals))
  }, [value, locale, numerals])
  const commit = () => {
    const n = parseWholeNumber(text)
    if (n === null || n < (def.min ?? 0) || n > (def.max ?? Infinity) || !onWrite(n)) {
      setBad(true)
      return
    }
    setBad(false)
    setText(fmt(n))
  }
  return (
    <RowFrame id={id} label={t(def.labelKey)} hint={t(def.descriptionKey)}>
      <input
        id={id}
        inputMode={keypad === 'decimal' ? 'decimal' : 'numeric'}
        dir="ltr"
        value={text}
        aria-invalid={bad}
        aria-describedby={`${id}-d ${id}-e`}
        onChange={(e) => {
          setText(e.target.value)
          setBad(false)
        }}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="block min-h-11 w-28 rounded-[16px] border border-line bg-transparent px-3 tabular-nums"
      />
      <p id={`${id}-e`} role={bad ? 'alert' : undefined} className="text-sm text-danger-text">
        {bad ? t('settings.study.range', { min: def.min ?? 0, max: def.max ?? 0 }) : ''}
      </p>
    </RowFrame>
  )
}

export function RowFrame({
  id,
  label,
  hint,
  children,
}: {
  id: string
  label: string
  hint?: string
  children: React.ReactNode
}) {
  const registered = SETTINGS_REGISTRY.has(id)
  const parentValue = useParentValue(id)
  const gated = parentValue === false
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      {/* A fieldset disables every control inside it, so a child row stays visible and says why. */}
      <fieldset disabled={gated} className="m-0 min-w-0 space-y-1.5 border-0 p-0">
        {children}
      </fieldset>
      {registered ? (
        <SettingRowMeta id={id} />
      ) : hint ? (
        <p className="text-sm text-tertiary" id={`${id}-d`}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function ToggleFrame({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  id: string
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
}) {
  const registered = SETTINGS_REGISTRY.has(id)
  const parentValue = useParentValue(id)
  return (
    <div id={id} className="space-y-1">
      <Toggle
        checked={checked}
        disabled={disabled || parentValue === false}
        onChange={onChange}
        label={<span className="label">{label}</span>}
        description={registered ? undefined : hint}
      />
      {registered ? <SettingRowMeta id={id} /> : null}
    </div>
  )
}

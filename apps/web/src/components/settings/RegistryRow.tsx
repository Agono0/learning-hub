'use client'

/**
 * One row drawn from a registry entry alone (SET-001 rule 2): the control follows the declared
 * type, the row carries the effect line, the starting value and the follow/override wording, and
 * every write goes through `writeStoredSetting`, which validates through the registry.
 */
import React from 'react'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { RowFrame, ToggleFrame } from '../../../app/settings/sections/rows'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

/** A row's field-level clamp, so a number the row's own surface would have to explain is never
 * written in the first place. */
function clampedNumber(value: number, range?: { min: number; max: number }): number {
  if (!range) return value
  return Math.min(range.max, Math.max(range.min, Math.round(value)))
}

export function RegistryRow({ id }: { id: string }) {
  const def = SETTINGS_REGISTRY.get(id) as SettingDef | undefined
  const value = useStoredSetting(id)
  const { t } = useAppTranslator()
  if (!def) return null
  const label = t(def.labelKey)
  if (def.type === 'boolean') {
    return (
      <ToggleFrame
        id={id}
        label={label}
        checked={Boolean(value)}
        onChange={(next) => writeStoredSetting(id, next)}
      />
    )
  }
  if (def.type === 'enum') {
    // An option that cannot act is disabled and its reason is shown under the row: never hidden.
    const reasons = def.optionReasons ?? {}
    const reason = Object.values(reasons)[0]
    return (
      <RowFrame id={id} label={label} hint={reason ? t(reason) : undefined}>
        <select
          id={id}
          className="input w-full"
          aria-describedby={`${id}-d`}
          value={String(value)}
          onChange={(e) => writeStoredSetting(id, e.target.value)}
        >
          {(def.options ?? []).map((option) => (
            <option key={option} value={option} disabled={Boolean(reasons[option])}>
              {t(def.optionLabelKeys?.[option] ?? option)}
            </option>
          ))}
        </select>
      </RowFrame>
    )
  }
  if (def.type === 'number') {
    return (
      <RowFrame id={id} label={label}>
        <input
          id={id}
          type="number"
          dir="ltr"
          className="input w-32"
          aria-describedby={`${id}-d`}
          min={def.inputRange?.min ?? def.min}
          max={def.inputRange?.max ?? def.max}
          step={def.max !== undefined && def.max <= 1 ? 0.05 : 1}
          value={Number(value)}
          onChange={(e) => {
            const next = e.target.valueAsNumber
            if (Number.isFinite(next)) writeStoredSetting(id, clampedNumber(next, def.inputRange))
          }}
        />
      </RowFrame>
    )
  }
  if (def.type === 'string') {
    return (
      <RowFrame id={id} label={label}>
        <input
          id={id}
          className="input w-full"
          aria-describedby={`${id}-d`}
          value={String(value)}
          onChange={(e) => writeStoredSetting(id, e.target.value)}
        />
      </RowFrame>
    )
  }
  return (
    <RowFrame id={id} label={label}>
      <p id={id} className="text-sm">
        {Array.isArray(value) ? value.join(', ') : String(value)}
      </p>
    </RowFrame>
  )
}

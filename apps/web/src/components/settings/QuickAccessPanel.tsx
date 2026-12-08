'use client'

/**
 * The five controls a reader changes while reading (DPT-004). The ids come from
 * `core/discover/quick`; each row is drawn from the registry entry, and the arrow keys move between
 * the controls in the order the panel lists them.
 */
import React, { useRef } from 'react'
import { SETTINGS_REGISTRY, type SettingValue } from '@learning-hub/core/settings/registry'
import { buildQuickAccess, nextQuickIndex } from '@learning-hub/core/discover/quick'
import { RegistryRow } from './RegistryRow'
import { readStoredSetting, useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'

export function QuickAccessPanel() {
  const { t } = useAppTranslator()
  // Re-render when any of the five changes; the registry read below is the source of values.
  useStoredSetting<string>('language.locale')
  const values: Record<string, SettingValue> = {}
  for (const def of SETTINGS_REGISTRY.values()) values[def.id] = readStoredSetting(def.id)
  const toggles = buildQuickAccess(SETTINGS_REGISTRY, values)
  const root = useRef<HTMLDivElement | null>(null)

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const controls = [
      ...(root.current?.querySelectorAll<HTMLElement>(
        '[data-quick-row] select, [data-quick-row] input, [data-quick-row] button[role="switch"]',
      ) ?? []),
    ]
    const at = controls.findIndex((el) => el === document.activeElement)
    const next = nextQuickIndex(at, controls.length, event.key === 'ArrowDown' ? 1 : -1)
    if (next < 0) return
    event.preventDefault()
    controls[next]?.focus()
  }

  return (
    <GlassPanel
      as="section"
      aria-labelledby="quick-access-title"
      data-quick-access
      radius={18}
      className="p-4 space-y-3"
    >
      <h2 id="quick-access-title" className="text-base font-semibold">
        {t('s6a.quick.title')}
      </h2>
      <p className="text-sm text-tertiary">{t('s6a.quick.hint')}</p>
      <div ref={root} onKeyDown={onKeyDown} className="space-y-4">
        {toggles.map((toggle) => (
          <div key={toggle.id} data-quick-row={toggle.id}>
            <RegistryRow id={toggle.id} />
          </div>
        ))}
      </div>
    </GlassPanel>
  )
}

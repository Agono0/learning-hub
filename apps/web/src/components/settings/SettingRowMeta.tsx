'use client'

/**
 * What every settings row says about itself (DPT-003, DPT-006, BIN-001, BIN-005, BIN-006).
 *
 * One line of effect, the value the row started at, a preview where one can be drawn, whether it
 * follows the system or overrides it, what a toggle is set to in words, why a child row is off,
 * and where its value lives. Every sentence is a catalog key read from the registry entry, so a
 * new registry row gets all of it without a page edit.
 *
 * The view is presentational so the rendered sentences can be tested without a store.
 */
import React from 'react'
import {
  SETTINGS_REGISTRY,
  settingDescription,
  type SettingDef,
  type SettingValue,
} from '@learning-hub/core'
import { explainSetting, type PreviewKind } from '@learning-hub/core/discover/explain'
import {
  resolveFollowChoice,
  systemSourceFor,
  type FollowState,
  type SystemSource,
} from '@learning-hub/core/discover/follow'
import { FONT_SCALE_PERCENT, type FontScale } from '@learning-hub/core/settings/appearance'
import { valueText } from '@learning-hub/core/settings/encoded-values'
import { childState } from '@learning-hub/core/state/depend'
import { toggleWording } from '@learning-hub/core/state/wording'
import { syncLabel } from '@learning-hub/core/state/sync'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

type T = (key: string, params?: Record<string, string | number>) => string

/** What the operating system asks for, read from media queries. Empty until mounted. */
export function useSystemPreferences(): Partial<Record<SystemSource, boolean>> {
  const [values, setValues] = React.useState<Partial<Record<SystemSource, boolean>>>({})
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const queries: Record<SystemSource, MediaQueryList> = {
      'prefers-reduced-motion': window.matchMedia('(prefers-reduced-motion: reduce)'),
      'prefers-contrast': window.matchMedia('(prefers-contrast: more)'),
    }
    const read = () =>
      setValues({
        'prefers-reduced-motion': queries['prefers-reduced-motion'].matches,
        'prefers-contrast': queries['prefers-contrast'].matches,
      })
    read()
    const list = Object.values(queries)
    list.forEach((q) => q.addEventListener?.('change', read))
    return () => list.forEach((q) => q.removeEventListener?.('change', read))
  }, [])
  return values
}

export interface RowMetaInput {
  def: SettingDef
  value: SettingValue
  t: T
  /** The parent switch's value, when the row has a parent. */
  parentValue?: boolean
  system?: Partial<Record<SystemSource, boolean>>
}

/** The follow/override sentence for a row, or null when it has no system counterpart. */
export function followSentence(
  def: SettingDef,
  value: SettingValue,
  system: Partial<Record<SystemSource, boolean>>,
  t: T,
): { state: FollowState; text: string } | null {
  if (systemSourceFor(def.id) === undefined || typeof value !== 'string') return null
  const state = resolveFollowChoice(def.id, value, system)
  return { state, text: t(state.labelKey) }
}

export function ParentReason({
  def,
  t,
  parentValue,
}: Pick<RowMetaInput, 'def' | 't' | 'parentValue'>) {
  if (!def.dependsOn) return null
  const dependency = { child: def.id, parent: def.dependsOn, childValue: '' }
  const state = childState(dependency, parentValue === false ? 'off' : 'on')
  if (state.enabled || !state.reason || !state.fix) return null
  const parent = SETTINGS_REGISTRY.get(def.dependsOn)
  const parentLabel = parent ? t(parent.labelKey) : def.dependsOn
  return (
    <p data-setting-depend={def.dependsOn} className="text-xs text-tertiary">
      {t(state.reason.key, { parent: parentLabel })}{' '}
      <a href={`#${state.fix.target}`} className="underline">
        {t(state.fix.key, { parent: parentLabel })}
      </a>
    </p>
  )
}

export function SettingPreview({
  kind,
  def,
  value,
  t,
}: {
  kind: PreviewKind
  def: SettingDef
  value: SettingValue
  t: T
}) {
  if (kind === 'none') return null
  if (kind === 'text') {
    const percent =
      def.id === 'appearance.font-scale' ? FONT_SCALE_PERCENT[value as FontScale] : 100
    return (
      <p
        data-preview="text"
        aria-hidden
        className="rounded-[12px] border border-line px-3 py-2"
        style={{ fontSize: `${percent ?? 100}%` }}
      >
        {t('s6a.preview.text')}
      </p>
    )
  }
  if (kind === 'motion') {
    const still = value === 'reduce'
    return (
      <div data-preview="motion" aria-hidden className="flex items-center gap-2 text-xs">
        <span
          className="inline-block h-3 w-3 rounded-full bg-current"
          style={still ? undefined : { animation: 'pulse 1.6s ease-in-out infinite' }}
        />
        {t('s6a.preview.motion')}
      </div>
    )
  }
  const strong = value === 'on'
  return (
    <div data-preview="contrast" aria-hidden className="flex items-center gap-2 text-xs">
      <span className={`inline-block h-4 w-8 rounded border ${strong ? 'border-2' : ''}`} />
      {t('s6a.preview.contrast')}
    </div>
  )
}

/** The explanation block under a row's control. */
export function SettingRowMetaView({ def, value, t, parentValue, system = {} }: RowMetaInput) {
  const explanation = explainSetting(def, value)
  const words = { on: t('a16.state.on'), off: t('a16.state.off') }
  const follow = followSentence(def, value, system, t)
  // No settings sync transport reports back yet, so an account row says it is not synced rather
  // than claiming a sync that did not happen.
  const syncKey = syncLabel({ synced: false, overriddenLocally: def.scope === 'device' }).key
  return (
    <div data-setting-meta={def.id} className="space-y-1">
      <p id={`${def.id}-d`} data-setting-effect className="text-sm text-tertiary">
        {settingDescription(def, t)}
      </p>
      <SettingPreview kind={explanation.preview} def={def} value={value} t={t} />
      {follow ? (
        <p data-setting-follow={follow.state.following ? 'system' : 'override'} className="text-xs">
          {follow.text}
        </p>
      ) : null}
      {def.type === 'boolean' ? (
        <p data-setting-state className="text-xs text-tertiary">
          {toggleWording(t(def.labelKey), value ? 'on' : 'off', words).text}
        </p>
      ) : null}
      <p data-setting-default className="text-xs text-tertiary">
        {explanation.atDefault
          ? t('s6a.row.atDefault')
          : t('s6a.row.started', { value: valueText(def, explanation.defaultValue, words) })}
        {' · '}
        <span data-setting-sync={syncKey}>{t(syncKey)}</span>
        {def.apply === 'reload' ? ` · ${t('s6a.row.reloadNote')}` : ''}
      </p>
      <ParentReason def={def} t={t} parentValue={parentValue} />
    </div>
  )
}

/** The value of the parent switch of a row, or undefined when the row has none. */
export function useParentValue(id: string): boolean | undefined {
  const parentId = SETTINGS_REGISTRY.get(id)?.dependsOn
  const parent = useStoredSetting<boolean>(parentId ?? id)
  return parentId ? Boolean(parent) : undefined
}

/** Reads the row's own value and parent, then draws the block. Renders nothing for an unknown id. */
export function SettingRowMeta({ id }: { id: string }) {
  const def = SETTINGS_REGISTRY.get(id)
  const value = useStoredSetting(id)
  const parentValue = useParentValue(id)
  const system = useSystemPreferences()
  const { t } = useAppTranslator()
  if (!def) return null
  return (
    <SettingRowMetaView def={def} value={value} t={t} parentValue={parentValue} system={system} />
  )
}

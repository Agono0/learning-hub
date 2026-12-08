'use client'

/**
 * Preset menu (spec 05.22 KNW-363): save the current view as a named
 * preset, apply one (a single undo step, handled by the caller pushing
 * the previous settings onto its undo stack), mark one preset the
 * default for the graph view and one for the local graph (rule 5), and
 * show the modified marker with an update action when the live settings
 * have drifted from the applied preset (rule 6). A preset that refers to
 * a deleted tag or space still loads; the broken condition is listed
 * (rule 7). Names are 1-60 chars, unique per person, 30 presets at most.
 */
import React, { useState } from 'react'
import './graph-lane-catalogs'

export const PRESET_NAME_MAX = 60
export const PRESET_CAP = 30

export interface PresetSummary {
  id: string
  name: string
  scope: 'personal' | 'workspace'
  isDefaultGraph: boolean
  isDefaultLocal: boolean
  /** Conditions that reference a deleted tag or space; shown when non-empty. */
  brokenConditions?: string[]
}

export interface PresetsProps {
  t: (key: string, vars?: Record<string, string | number>) => string
  presets: PresetSummary[]
  /** Id of the preset whose settings are live, if one is applied. */
  appliedId: string | null
  /** True when the live settings differ from the applied preset. */
  modified: boolean
  target: 'graph' | 'local'
  onSave: (name: string) => Promise<void> | void
  onApply: (id: string) => void
  onUpdate: (id: string) => Promise<void> | void
  onSetDefault: (id: string | null, target: 'graph' | 'local') => void
  onDelete: (id: string) => void
  error?: string | null
}

export function validPresetName(name: string): boolean {
  const trimmed = name.trim()
  return trimmed.length >= 1 && trimmed.length <= PRESET_NAME_MAX
}

export function Presets(props: PresetsProps) {
  const { t } = props
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!validPresetName(name)) return
    setBusy(true)
    try {
      await props.onSave(name.trim())
      setName('')
    } finally {
      setBusy(false)
    }
  }

  const isDefault = (p: PresetSummary) =>
    props.target === 'graph' ? p.isDefaultGraph : p.isDefaultLocal

  return (
    <section aria-label={t('graph.presets.title')} className="text-sm" data-testid="graph-presets">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{t('graph.presets.title')}</span>
        <input
          aria-label={t('graph.presets.name')}
          value={name}
          maxLength={PRESET_NAME_MAX}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('graph.presets.name-placeholder')}
          className="rounded border border-neutral-300 px-2 py-0.5 dark:border-neutral-700"
        />
        <button
          type="button"
          onClick={save}
          disabled={busy || !validPresetName(name) || props.presets.length >= PRESET_CAP}
          className="rounded border border-neutral-300 px-2 py-0.5 disabled:opacity-50 dark:border-neutral-700"
        >
          {t('graph.presets.save')}
        </button>
        {props.presets.length >= PRESET_CAP && (
          <span className="text-xs text-neutral-500">
            {t('graph.presets.cap', { cap: PRESET_CAP })}
          </span>
        )}
      </div>
      {props.error && (
        <p dir="auto" className="mt-1 text-xs text-danger-text" role="alert">
          {props.error}
        </p>
      )}

      <ul className="mt-2 divide-y divide-neutral-200 dark:divide-neutral-800">
        {props.presets.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2 py-1">
            <button type="button" onClick={() => props.onApply(p.id)} className="underline">
              {p.name}
            </button>
            {p.scope === 'workspace' && (
              <span className="rounded bg-neutral-100 px-1 text-xs dark:bg-neutral-800">
                {t('graph.presets.shared')}
              </span>
            )}
            {isDefault(p) && (
              <span className="rounded bg-blue-100 px-1 text-xs dark:bg-blue-900">
                {t('graph.presets.default')}
              </span>
            )}
            {props.appliedId === p.id && props.modified && (
              <>
                <span className="text-xs text-status-warning-text" role="status">
                  {t('graph.presets.modified')}
                </span>
                <button
                  type="button"
                  onClick={() => props.onUpdate(p.id)}
                  className="text-xs underline"
                >
                  {t('graph.presets.update')}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => props.onSetDefault(isDefault(p) ? null : p.id, props.target)}
              aria-pressed={isDefault(p)}
              className="text-xs underline"
            >
              {isDefault(p) ? t('graph.presets.unset-default') : t('graph.presets.set-default')}
            </button>
            <button
              type="button"
              onClick={() => props.onDelete(p.id)}
              aria-label={t('graph.presets.delete', { name: p.name })}
              className="text-xs text-neutral-500"
            >
              ×
            </button>
            {p.brokenConditions && p.brokenConditions.length > 0 && (
              <span className="w-full text-xs text-status-warning-text">
                {t('graph.presets.broken', { conditions: p.brokenConditions.join(', ') })}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

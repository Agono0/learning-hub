'use client'

import React, { useEffect, useState } from 'react'
import {
  STYLE_FIELDS,
  clearStyleField,
  colorToHex,
  readStyleField,
  setStyleField,
  styleValueFromInput,
  type StyleField,
} from '@learning-hub/core/template-editor'
import type { CommandResult } from '@learning-hub/core/template-editor'
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import { SelectField, TextField } from '@/ui'

type T = (key: string, params?: Record<string, string | number>) => string
const GROUPS = ['spacing', 'layout', 'type', 'color', 'effects'] as const

function FieldRow({
  doc,
  nodeId,
  field,
  width,
  breakpointId,
  run,
  t,
}: {
  doc: TemplateDocument
  nodeId: string
  field: StyleField
  width: number
  breakpointId?: string
  run: (make: (d: TemplateDocument) => CommandResult) => boolean
  t: T
}) {
  const state = readStyleField(doc, nodeId, field.property, width, breakpointId)
  const eff = state.effective
  const shown = eff && (eff.type === 'length' || eff.type === 'number') ? String(eff.number) : ''
  const [draft, setDraft] = useState(shown)
  useEffect(() => {
    setDraft((d) => (d !== '' && Number(d) === Number(shown) ? d : shown))
  }, [shown, nodeId, breakpointId])
  const label = t(field.labelKey)
  const apply = (raw: string | number) => {
    if (styleValueFromInput(field, raw) === null) return
    run((d) => setStyleField(d, nodeId, field, raw, breakpointId))
  }
  let control: React.ReactNode
  if (field.kind === 'keyword')
    control = (
      <SelectField
        label={label}
        value={eff?.type === 'keyword' ? eff.name : ''}
        onChange={(e) => e.target.value && apply(e.target.value)}
      >
        <option value="">{t('template.style.source.none')}</option>
        {field.options?.map((o) => (
          <option key={o} value={o}>
            {t(`template.choice.${o}`)}
          </option>
        ))}
      </SelectField>
    )
  else if (field.kind === 'color')
    control = (
      <label className="block space-y-1">
        <span className="text-sm font-medium">{label}</span>
        <input
          type="color"
          aria-label={label}
          value={colorToHex(eff) ?? '#000000'}
          onChange={(e) => apply(e.target.value)}
          className="block h-9 w-full cursor-pointer rounded-xl border border-(--hub-border) bg-transparent"
        />
      </label>
    )
  else
    control = (
      <TextField
        label={label}
        type="number"
        min={field.min}
        max={field.max}
        step={field.step ?? 1}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value)
          apply(e.target.value)
        }}
      />
    )
  return (
    <div className="space-y-1">
      {control}
      <div className="flex items-center gap-2 text-xs text-tertiary">
        <span>{t(`template.style.source.${state.source}`)}</span>
        {state.source === 'local' && (
          <button
            type="button"
            className="underline-offset-2 hover:underline"
            onClick={() => run((d) => clearStyleField(d, nodeId, field.property, breakpointId))}
          >
            {t('template.style.clear')}
          </button>
        )}
      </div>
    </div>
  )
}

/** Style controls for one node at the active preview size (VTB-241). */
export function StyleSection(props: {
  doc: TemplateDocument
  nodeId: string
  width: number
  breakpointId?: string
  sizeLabel: string
  run: (make: (d: TemplateDocument) => CommandResult) => boolean
  t: T
}) {
  const { t } = props
  return (
    <section className="space-y-3 border-t border-(--hub-border) pt-3" data-testid="style-section">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
        {t('template.style.title')}
      </h3>
      <p className="text-xs text-tertiary">{t('template.style.for', { size: props.sizeLabel })}</p>
      {GROUPS.map((g) => (
        <div key={g} className="space-y-2">
          <div className="text-xs text-tertiary">{t(`template.style.group.${g}`)}</div>
          <div className="grid grid-cols-2 gap-2">
            {STYLE_FIELDS.filter((f) => f.group === g).map((f) => (
              <FieldRow key={f.property + props.nodeId} field={f} {...props} />
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

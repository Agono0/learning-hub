'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  STYLE_FIELDS,
  clearStyleField,
  colorToHex,
  editTargetLayerId,
  explainNodeStyle,
  getStyleField,
  readStyleField,
  setStyleField,
  setStyleFieldValue,
  styleSources,
  styleValueFromInput,
  tokenizeLocalLayer,
  tokensForField,
  type StyleField,
} from '@learning-hub/core/template-editor'
import type { CommandResult } from '@learning-hub/core/template-editor'
import { valueToCss, type TemplateDocument } from '@learning-hub/core/template-doc'
import { Button, SelectField, TextField } from '@/ui'
import './template-studio-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string
const GROUPS = ['spacing', 'layout', 'type', 'color', 'effects'] as const

/** The layers a node's style merges, in order, with the one an edit goes to (rule 1). */
function SourceBar({
  doc,
  nodeId,
  editLayerId,
  onPick,
  run,
  t,
}: {
  doc: TemplateDocument
  nodeId: string
  editLayerId?: string
  onPick: (layerId: string) => void
  run: (make: (d: TemplateDocument) => CommandResult) => boolean
  t: T
}) {
  const sources = styleSources(doc, nodeId)
  const local = sources.find((s) => s.isEditTarget)
  const [name, setName] = useState('')
  const canTokenize = !!local && local.declarationCount > 0
  const sourceLabel = (type: string) =>
    type === 'token'
      ? t('template.style.source.token')
      : type === 'local'
        ? t('template.style.source.local')
        : t('template.style.source.kind')
  return (
    <div className="space-y-2" data-testid="style-sources">
      <div className="text-xs text-tertiary">{t('template.style.sources')}</div>
      {sources.length === 0 ? (
        <p className="text-xs text-tertiary">{t('template.style.noSources')}</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {sources.map((s) => {
            const active = s.id === editLayerId
            // Widget defaults are read only: a node cannot edit a shared layer.
            const pickable = s.type !== 'kindDefault'
            const chip = (
              <>
                <span dir="auto">{s.name ?? sourceLabel(s.type)}</span>
                {active && (
                  <span className="ms-1 text-10 text-tertiary">
                    {t('template.style.editTarget')}
                  </span>
                )}
              </>
            )
            const cls =
              'rounded-xl border px-2 py-1 text-xs transition-colors ' +
              (active
                ? 'border-(--ac-strong) bg-neutral-100 font-medium text-strong dark:bg-(--hub-panel-2)'
                : 'border-neutral-200 dark:border-(--hub-border) text-tertiary')
            return (
              <li key={s.id}>
                {pickable ? (
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onPick(s.id)}
                    data-testid="style-source"
                    className={cls + ' hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'}
                  >
                    {chip}
                  </button>
                ) : (
                  <span data-testid="style-source" className={cls}>
                    {chip}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {canTokenize && (
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <TextField
              label={t('template.style.tokenName')}
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <Button
            variant="secondary"
            disabled={name.trim() === ''}
            onClick={() => {
              if (run((d) => tokenizeLocalLayer(d, nodeId, name))) setName('')
            }}
          >
            {t('template.style.tokenCreate')}
          </Button>
        </div>
      )}
    </div>
  )
}

/** Which layer won each property, and whether a token it names is missing (rule 6). */
function EffectiveStyle({
  doc,
  nodeId,
  width,
  t,
}: {
  doc: TemplateDocument
  nodeId: string
  width: number
  t: T
}) {
  const [open, setOpen] = useState(false)
  const rows = useMemo(() => explainNodeStyle(doc, nodeId, { width }), [doc, nodeId, width])
  return (
    <div className="space-y-2" data-testid="effective-style">
      <Button variant="ghost" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? t('template.style.effectiveHide') : t('template.style.effective')}
      </Button>
      {open && (
        <ul className="space-y-1">
          {rows.map((row) => {
            const field = getStyleField(row.property)
            const label = field ? t(field.labelKey) : row.property
            const winner =
              row.layerName ??
              (row.layerType === 'local'
                ? t('template.style.source.local')
                : t('template.style.source.kind'))
            const bp = doc.breakpoints.find((b) => b.id === row.breakpoint)
            return (
              <li
                key={row.property}
                className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs"
                data-testid="effective-row"
              >
                <span className="text-strong">{label}</span>
                <code dir="ltr" className="text-tertiary">
                  {valueToCss(row.value)}
                </code>
                <span className="text-tertiary">
                  {t('template.style.winner', { layer: winner, size: bp?.label ?? '' })}
                </span>
                {row.missingToken && (
                  <span className="font-medium text-danger-text">
                    {t('template.style.missingToken')}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function FieldRow({
  doc,
  nodeId,
  field,
  width,
  breakpointId,
  layerId,
  run,
  t,
}: {
  doc: TemplateDocument
  nodeId: string
  field: StyleField
  width: number
  breakpointId?: string
  layerId?: string
  run: (make: (d: TemplateDocument) => CommandResult) => boolean
  t: T
}) {
  const state = readStyleField(doc, nodeId, field.property, width, breakpointId, layerId)
  const eff = state.effective
  const shown = eff && (eff.type === 'length' || eff.type === 'number') ? String(eff.number) : ''
  const [draft, setDraft] = useState(shown)
  useEffect(() => {
    setDraft((d) => (d !== '' && Number(d) === Number(shown) ? d : shown))
  }, [shown, nodeId, breakpointId, layerId])
  const label = t(field.labelKey)
  /** Set when the last value was outside the allowed range and got pulled back (rule 4). */
  const [clamped, setClamped] = useState<string | null>(null)
  const apply = (raw: string | number) => {
    const value = styleValueFromInput(field, raw)
    if (value === null) return
    if ((value.type === 'length' || value.type === 'number') && field.min !== undefined) {
      const n = value.number
      const c = Math.min(field.max ?? n, Math.max(field.min, n))
      setClamped(c === n ? null : String(c))
    } else setClamped(null)
    run((d) => setStyleField(d, nodeId, field, raw, breakpointId, layerId))
  }
  // A field that points at a token shows the token and offers to go back to a value.
  const tokenRef = eff && eff.type === 'token' ? eff.ref : null
  const tokens = tokensForField(doc, field.property)
  const pickToken = (ref: string) => {
    setClamped(null)
    run((d) => setStyleFieldValue(d, nodeId, field, { type: 'token', ref }, breakpointId, layerId))
  }
  const unit = eff && eff.type === 'length' ? eff.unit : 'px'
  const changeUnit = (next: string) => {
    if (!eff || eff.type !== 'length') return
    const n = Math.min(field.max ?? eff.number, Math.max(field.min ?? eff.number, eff.number))
    run((d) =>
      setStyleFieldValue(
        d,
        nodeId,
        field,
        { type: 'length', unit: next as 'px' | 'rem' | 'em' | 'percent', number: n },
        breakpointId,
        layerId,
      ),
    )
  }
  let control: React.ReactNode
  if (tokenRef)
    control = (
      <div className="space-y-1">
        <span className="label block">{label}</span>
        <p className="text-sm text-strong" dir="auto">
          {t('template.style.tokenValue', { name: tokenRef })}
        </p>
      </div>
    )
  else if (field.kind === 'keyword')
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
        <span className="relative block h-9 w-full overflow-hidden rounded-xl border border-neutral-200 dark:border-(--hub-border)">
          {colorToHex(eff) === null && (
            <span
              aria-hidden="true"
              data-testid="color-unset"
              className="pointer-events-none absolute inset-0 bg-white"
              style={{
                backgroundImage:
                  'conic-gradient(#d4d4d8 25%, #ffffff 0 50%, #d4d4d8 0 75%, #ffffff 0)',
                backgroundSize: '12px 12px',
              }}
            />
          )}
          <input
            type="color"
            aria-label={label}
            value={colorToHex(eff) ?? '#000000'}
            onChange={(e) => apply(e.target.value)}
            className={
              'absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent p-0 ' +
              (colorToHex(eff) === null ? 'opacity-0' : '')
            }
          />
        </span>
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
      <div className="flex flex-wrap items-center gap-1">
        {field.kind === 'length' && !tokenRef && (
          <select
            aria-label={t('template.style.unit')}
            value={unit}
            onChange={(e) => changeUnit(e.target.value)}
            className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-transparent px-1 py-0.5 text-xs"
            data-testid="style-unit"
          >
            {['px', 'rem', 'em', 'percent'].map((u) => (
              <option key={u} value={u}>
                {u === 'percent' ? '%' : u}
              </option>
            ))}
          </select>
        )}
        {tokens.length > 0 && (
          <select
            aria-label={t('template.style.useToken')}
            value={tokenRef ?? ''}
            onChange={(e) => e.target.value && pickToken(e.target.value)}
            className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-transparent px-1 py-0.5 text-xs"
            data-testid="style-token"
          >
            <option value="">{t('template.style.tokenNone')}</option>
            {tokens.map((tk) => (
              <option key={tk.layerId} value={tk.name}>
                {tk.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {clamped && (
        <p className="text-xs text-amber-700 dark:text-amber-400" role="status">
          {t('template.style.clamped', { value: clamped })}
        </p>
      )}
      <div className="flex items-center gap-2 text-xs text-tertiary">
        <span>{t(`template.style.source.${state.source}`)}</span>
        {state.source === 'local' && (
          <button
            type="button"
            className="underline-offset-2 hover:underline"
            onClick={() =>
              run((d) => clearStyleField(d, nodeId, field.property, breakpointId, layerId))
            }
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
  const sources = styleSources(props.doc, props.nodeId)
  const [editLayerId, setEditLayerId] = useState<string | undefined>(() =>
    editTargetLayerId(props.doc, props.nodeId),
  )
  // Keep the edit target valid when the node changes or a token replaces its layer.
  useEffect(() => {
    const known = sources.some((s) => s.id === editLayerId)
    if (!known) setEditLayerId(editTargetLayerId(props.doc, props.nodeId))
  }, [sources, editLayerId, props.doc, props.nodeId])
  return (
    <section
      className="space-y-3 border-t border-neutral-200 dark:border-(--hub-border) pt-3"
      data-testid="style-section"
    >
      <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
        {t('template.style.title')}
      </h3>
      <p className="text-xs text-tertiary">{t('template.style.for', { size: props.sizeLabel })}</p>
      <SourceBar
        doc={props.doc}
        nodeId={props.nodeId}
        editLayerId={editLayerId}
        onPick={setEditLayerId}
        run={props.run}
        t={t}
      />
      {GROUPS.map((g) => (
        <div key={g} className="space-y-2">
          <div className="text-xs text-tertiary">{t(`template.style.group.${g}`)}</div>
          <div className="grid grid-cols-2 gap-2">
            {STYLE_FIELDS.filter((f) => f.group === g).map((f) => (
              <FieldRow
                // The key stays stable across an edit-target change, so a notice the
                // field just raised is not thrown away when a layer is created.
                key={f.property + props.nodeId}
                field={f}
                {...props}
                layerId={editLayerId}
              />
            ))}
          </div>
        </div>
      ))}
      <EffectiveStyle doc={props.doc} nodeId={props.nodeId} width={props.width} t={t} />
    </section>
  )
}

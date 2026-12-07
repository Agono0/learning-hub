'use client'

/**
 * The link builder for prefilled answers (FPF-001 rule 2, FPF-003 rules 4 and
 * 6, spec 14.15). The owner types sample answers for the fields that allow a
 * link to fill them, and the builder shows the address to share. It names
 * fields by their stable id and choices by their option id, never by label,
 * so renaming a label leaves the link working. Values that look like personal
 * data raise a warning and stay allowed. The builder states loading, empty
 * (no field allows a link), error and unpublished, in both languages.
 */
import React, { useState } from 'react'

import { personalDataWarnings } from '@learning-hub/core/forms'
import {
  buildPrefillLink,
  linkChoices,
  type EditorField,
  type SnapshotProperty,
} from '@/lib/form-editor'
import { publicLink } from '@/lib/form-owner'
import { Button, Callout, SelectField, TextField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './forms-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export function FormPrefillLinkBuilder({
  fields,
  properties,
  publicId,
  loading,
  error,
  locale,
}: {
  fields: EditorField[]
  properties: SnapshotProperty[]
  publicId: string | null
  /** The fields have not arrived yet. */
  loading: boolean
  /** The fields could not be loaded. The builder says so without the raw text. */
  error: boolean
  locale?: string
}) {
  const tr = useAppTranslator(locale)
  const choices = linkChoices(fields, properties)
  const [values, setValues] = useState<Record<string, string>>({})
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle')

  // Only the values of fields that are still choices reach the link, so a
  // field whose prefill switch was turned off never leaks through here.
  const chosen: Record<string, string> = {}
  for (const c of choices) {
    const v = values[c.fieldId]
    if (v !== undefined && v.trim() !== '') chosen[c.fieldId] = v
  }
  const origin = typeof window === 'undefined' ? '' : window.location.origin
  const link = publicId ? buildPrefillLink(publicLink(origin, publicId), chosen) : ''
  const warnings = personalDataWarnings(chosen)

  const set = (fieldId: string, value: string) => setValues((cur) => ({ ...cur, [fieldId]: value }))

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied('done')
    } catch {
      setCopied('failed')
    }
  }

  return (
    <GlassPanel as="section" radius={18} aria-labelledby="fpf-builder" className="space-y-3 p-4">
      <h3 id="fpf-builder" className="font-semibold">
        {tr.t('fpf.builder.title')}
      </h3>
      <p className="text-sm text-tertiary">{tr.t('fpf.builder.subtitle')}</p>

      {loading ? (
        <p role="status">{tr.t('fpf.builder.loading')}</p>
      ) : error ? (
        <Callout tone="danger">{tr.t('fpf.builder.error')}</Callout>
      ) : publicId === null ? (
        <p>{tr.t('fpf.builder.unpublished')}</p>
      ) : choices.length === 0 ? (
        <p>{tr.t('fpf.builder.empty')}</p>
      ) : (
        <>
          {choices.map((c) => {
            const label = tr.t('fpf.builder.value', { label: c.label })
            const current = values[c.fieldId] ?? ''
            if (c.propertyType === 'checkbox')
              return (
                <SelectField
                  key={c.fieldId}
                  label={label}
                  value={current}
                  onChange={(e) => set(c.fieldId, e.target.value)}
                >
                  <option value="">{tr.t('fpf.builder.choose')}</option>
                  <option value="true">{tr.t('fpf.builder.yes')}</option>
                  <option value="false">{tr.t('fpf.builder.no')}</option>
                </SelectField>
              )
            if (c.propertyType === 'select')
              return (
                <SelectField
                  key={c.fieldId}
                  label={label}
                  value={current}
                  onChange={(e) => set(c.fieldId, e.target.value)}
                >
                  <option value="">{tr.t('fpf.builder.choose')}</option>
                  {c.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </SelectField>
              )
            if (c.propertyType === 'multi_select') {
              const picked = current.split(',').filter((id) => id !== '')
              return (
                <fieldset key={c.fieldId} className="space-y-2">
                  <legend className="text-sm font-medium">{label}</legend>
                  {c.options.map((o) => (
                    <Toggle
                      key={o.id}
                      checked={picked.includes(o.id)}
                      onChange={(on) =>
                        set(
                          c.fieldId,
                          (on ? [...picked, o.id] : picked.filter((id) => id !== o.id)).join(','),
                        )
                      }
                      label={o.label}
                    />
                  ))}
                </fieldset>
              )
            }
            return (
              <TextField
                key={c.fieldId}
                label={label}
                type={
                  c.propertyType === 'number'
                    ? 'number'
                    : c.propertyType === 'date'
                      ? 'date'
                      : 'text'
                }
                value={current}
                onChange={(e) => set(c.fieldId, e.target.value)}
              />
            )
          })}

          {warnings.map((w) => (
            <Callout key={w.fieldId} tone="warning">
              {tr.t(`fpf.builder.personal.${w.kind}`)}
            </Callout>
          ))}

          <p className="text-sm text-tertiary">{tr.t('fpf.builder.hidden')}</p>
          <Callout tone="neutral">{tr.t('fpf.builder.visible')}</Callout>

          <div className="space-y-2">
            <p className="text-sm font-medium">{tr.t('fpf.builder.output')}</p>
            <p className="break-all text-sm" dir="ltr">
              {link}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" onClick={copy}>
                {tr.t('fpf.builder.copy')}
              </Button>
              {copied === 'done' ? <span role="status">{tr.t('fpf.builder.copied')}</span> : null}
              {copied === 'failed' ? (
                <span role="alert" className="text-danger-text">
                  {tr.t('fpf.builder.copyFailed')}
                </span>
              ) : null}
            </div>
          </div>
        </>
      )}
    </GlassPanel>
  )
}

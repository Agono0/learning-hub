'use client'

/**
 * The field editor (FFM-002, FFM-004): the fields of one form in order, with
 * add (from the database properties not yet on the form), edit (label, help,
 * required, read-only and the type's limits), move up and down, and remove
 * with a confirm. Every save goes through the same server rules as an add, so
 * the page never shows a state the server would refuse. A field whose
 * property is gone or retyped is flagged, never made to look healthy.
 */
import React, { useCallback, useEffect, useState } from 'react'
import {
  canPrefill,
  proposeFieldsFromPaste,
  type PastedFieldProposal,
} from '@learning-hub/core/forms'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import {
  EMPTY_RULE_INPUTS,
  availableProperties,
  healthNote,
  inputsFromRules,
  moveId,
  rulesFromInputs,
  withPrefill,
  type EditorField,
  type RuleInputs,
  type SnapshotProperty,
} from '@/lib/form-editor'
import { FormPrefillLinkBuilder } from './FormPrefillLinkBuilder'
import { Badge, Button, Callout, SelectField, TextArea, TextField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './forms-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'
import { GlassPanel } from '@/components/ui/glass-panel'

type Translate = (key: string, params?: Record<string, string | number>) => string

/**
 * The sentence for each limit the builder can hit (FFM-009 rule 2, #3946). The server sends the
 * limit it applied in `params`, so the number in the sentence comes from the code that refused the
 * write, never from copy here. The binding is named `..._KEY` because the surface catalog generator
 * only carries keys it can see: a template built at the call site would ship as a dotted key.
 */
const FORM_LIMIT_KEY = {
  fields: 'l7.forms.limit.fields',
  sections: 'l7.forms.limit.sections',
  conditions: 'l7.forms.limit.conditions',
  fileFields: 'l7.forms.limit.fileFields',
} as const

/**
 * The limit's own sentence, or null when the save failed for some other reason. A `form_limit`
 * refusal with no readable number is not guessed at: the caller falls back to the generic line.
 */
function formLimitText(error: unknown, t: Translate): string | null {
  if (!(error instanceof HubApiError) || error.code !== 'form_limit') return null
  const detail = error.detail as { params?: unknown } | undefined
  const params = (detail?.params ?? detail) as { what?: unknown; max?: unknown } | undefined
  const what = typeof params?.what === 'string' ? params.what : ''
  const key = (FORM_LIMIT_KEY as Record<string, string>)[what]
  const max = params?.max
  if (!key || typeof max !== 'number') return null
  return t(key, { max })
}

export function FormFieldsEditor({
  formId,
  properties,
  changed,
  publicId = null,
  locale: requestedLocale,
}: {
  formId: string
  properties: SnapshotProperty[]
  changed: () => void
  /** The published link id; null until the form is published (FPF-001 builder). */
  publicId?: string | null
  /** The reader's locale for the catalog copy; English until the workspace is. */
  locale?: string
}) {
  const tr = useAppTranslator(requestedLocale)
  const locale = tr.locale
  const [fields, setFields] = useState<EditorField[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  // Add form
  const [propertyId, setPropertyId] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [newRequired, setNewRequired] = useState(false)
  // Paste a list (QIM-001): the preview holds proposals until the owner
  // confirms, and nothing exists before that.
  const [pasted, setPasted] = useState('')
  const [proposals, setProposals] = useState<PastedFieldProposal[] | null>(null)
  const [pasteNote, setPasteNote] = useState('')
  // Edit form
  const [label, setLabel] = useState('')
  const [help, setHelp] = useState('')
  const [required, setRequired] = useState(false)
  const [readOnly, setReadOnly] = useState(false)
  const [inputs, setInputs] = useState<RuleInputs>(EMPTY_RULE_INPUTS)
  // FPF-001: whether a link may fill the field being edited.
  const [prefill, setPrefill] = useState(false)
  // The builder's own loading and error states (the page error line is shared).
  const [loaded, setLoaded] = useState(false)
  // The read that failed, kept as the error itself: the component owns the sentence, the tone and
  // the retry, and the retry is the read this file already knows how to repeat.
  const [loadError, setLoadError] = useState<unknown>(null)

  const load = useCallback(async () => {
    try {
      const r = await apiGet<{ fields: EditorField[] }>(`/api/forms/${formId}`)
      setFields(r.fields)
      setError('')
      setLoadError(null)
    } catch (e) {
      setLoadError(e)
    } finally {
      setLoaded(true)
    }
  }, [formId])
  useEffect(() => {
    void load()
  }, [load])

  const free = availableProperties(properties, fields)
  const chosen = free.find((p) => p.id === propertyId) ?? free[0]

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(done)
      await load()
      changed()
      return true
    } catch (e) {
      setError(formLimitText(e, tr.t) ?? writeFailureText(e, 'failure.what.change'))
      return false
    } finally {
      setBusy(false)
    }
  }

  const startEdit = (f: EditorField) => {
    setEditing(f.id)
    setRemoving(null)
    setLabel(f.label)
    setHelp(f.help)
    setRequired(f.required)
    setReadOnly(f.readOnly)
    setInputs(inputsFromRules(f.rules))
    setPrefill(f.rules.prefill === true)
  }

  async function saveEdit(f: EditorField, event: React.FormEvent) {
    event.preventDefault()
    const parsed = rulesFromInputs(f.propertyType, inputs, f.rules)
    if ('error' in parsed) {
      setError(parsed.error)
      return
    }
    const ok = await run(
      () =>
        apiSend(`/api/forms/${formId}/fields/${f.id}`, 'PATCH', {
          label,
          help,
          required: readOnly ? false : required,
          readOnly,
          rules: withPrefill(
            parsed.rules,
            prefill && !readOnly && canPrefill({ propertyType: f.propertyType, readOnly: false }),
          ),
        }),
      'Saved.',
    )
    if (ok) setEditing(null)
  }

  return (
    <section aria-labelledby="fe-title" className="space-y-4">
      <h2 id="fe-title" className="text-lg font-semibold">
        {/* The same word the fields tab carries. The family is the tab's, because no heading key
            exists for this editor; the words are the same and the concept is the same list (#8024). */}
        {tr.t('s4.el.forms.tab.fields')}
      </h2>
      {loadError ? (
        <LoadFailure error={loadError} what="failure.what.this" onRetry={() => void load()} />
      ) : null}
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {notice ? <Callout tone="success">{notice}</Callout> : null}
      {/* A read that failed is not a form with no fields: the list is empty
          because nothing arrived, and "add one below" would have the owner
          build on top of fields they never saw. */}
      {!loadError && fields.length === 0 ? <p>{tr.t('s4.el.forms.fields.none')}</p> : null}
      <ol className="space-y-2">
        {fields.map((f, i) => {
          const note = healthNote(f, properties)
          const propName = properties.find((p) => p.id === f.propertyId)?.name ?? f.propertyId
          return (
            <li key={f.id} className="panel space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <strong dir="auto">{f.label}</strong>
                <Badge tone="neutral">{f.propertyType}</Badge>
                {f.required ? <Badge tone="accent">required</Badge> : null}
                {f.readOnly ? <Badge tone="neutral">read-only</Badge> : null}
                {f.rules.prefill === true ? (
                  <Badge tone="cyan">{tr.t('fpf.badge.link')}</Badge>
                ) : null}
                {f.rules.visibleWhen ? <Badge tone="cyan">conditional</Badge> : null}
                <span className="text-sm text-tertiary" dir="auto">
                  {propName}
                </span>
              </div>
              {note ? <Callout tone="warning">{note}</Callout> : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={busy || i === 0}
                  onClick={() =>
                    run(
                      () =>
                        apiSend(`/api/forms/${formId}/fields/order`, 'POST', {
                          ids: moveId(
                            fields.map((x) => x.id),
                            f.id,
                            -1,
                          ),
                        }),
                      `Moved ${f.label} up.`,
                    )
                  }
                >
                  Move {f.label} up
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy || i === fields.length - 1}
                  onClick={() =>
                    run(
                      () =>
                        apiSend(`/api/forms/${formId}/fields/order`, 'POST', {
                          ids: moveId(
                            fields.map((x) => x.id),
                            f.id,
                            1,
                          ),
                        }),
                      `Moved ${f.label} down.`,
                    )
                  }
                >
                  Move {f.label} down
                </Button>
                <Button
                  variant="secondary"
                  aria-expanded={editing === f.id}
                  onClick={() => (editing === f.id ? setEditing(null) : startEdit(f))}
                >
                  Edit {f.label}
                </Button>
                {removing === f.id ? (
                  <>
                    <Button
                      variant="danger"
                      loading={busy}
                      onClick={() =>
                        run(
                          () => apiSend(`/api/forms/${formId}/fields?fieldId=${f.id}`, 'DELETE'),
                          `Removed ${f.label}.`,
                        ).then(() => setRemoving(null))
                      }
                    >
                      Confirm remove {f.label}
                    </Button>
                    <Button variant="ghost" onClick={() => setRemoving(null)}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setRemoving(f.id)
                      setEditing(null)
                    }}
                  >
                    Remove {f.label}
                  </Button>
                )}
              </div>
              {removing === f.id ? (
                <p className="text-sm">
                  The field leaves the form. Answers already sent are kept; the database property is
                  not changed.
                </p>
              ) : null}
              {editing === f.id ? (
                <form onSubmit={(e) => saveEdit(f, e)} className="space-y-3">
                  <TextField
                    label="Label"
                    value={label}
                    maxLength={200}
                    required
                    requiredLabel="required"
                    onChange={(e) => setLabel(e.target.value)}
                  />
                  <TextArea
                    label={tr.t('s4.el.forms.fields.helpLabel')}
                    rows={2}
                    maxLength={2000}
                    value={help}
                    onChange={(e) => setHelp(e.target.value)}
                  />
                  <Toggle
                    checked={required && !readOnly}
                    onChange={setRequired}
                    disabled={readOnly}
                    label="Required"
                  />
                  <Toggle
                    checked={readOnly}
                    onChange={(v) => {
                      setReadOnly(v)
                      if (v) {
                        setRequired(false)
                        setPrefill(false)
                      }
                    }}
                    label="Read-only"
                    description="Shows the value and never accepts input."
                  />
                  {canPrefill({ propertyType: f.propertyType, readOnly: false }) ? (
                    <Toggle
                      checked={prefill && !readOnly}
                      onChange={setPrefill}
                      disabled={readOnly}
                      label={tr.t('fpf.toggle.label')}
                      description={readOnly ? tr.t('fpf.toggle.readOnly') : tr.t('fpf.toggle.hint')}
                    />
                  ) : null}
                  {f.propertyType === 'title' || f.propertyType === 'text' ? (
                    <TextField
                      label={tr.t('s4.el.forms.fields.longest')}
                      type="number"
                      min={1}
                      value={inputs.maxChars}
                      onChange={(e) => setInputs({ ...inputs, maxChars: e.target.value })}
                    />
                  ) : null}
                  {f.propertyType === 'number' ? (
                    <>
                      <TextField
                        label={tr.t('s4.el.forms.fields.smallest')}
                        type="number"
                        value={inputs.min}
                        onChange={(e) => setInputs({ ...inputs, min: e.target.value })}
                      />
                      <TextField
                        label={tr.t('s4.el.forms.fields.largest')}
                        type="number"
                        value={inputs.max}
                        onChange={(e) => setInputs({ ...inputs, max: e.target.value })}
                      />
                      {/* RSF-001: a number field with a scale is a rating. */}
                      <TextField
                        label={tr.t('l7.forms.rating.scale.label')}
                        type="number"
                        inputMode="numeric"
                        min={3}
                        max={10}
                        value={inputs.scale}
                        onChange={(e) => setInputs({ ...inputs, scale: e.target.value })}
                        hint={tr.t('l7.forms.rating.scale.hint')}
                      />
                      {inputs.scale.trim() !== '' ? (
                        <>
                          <SelectField
                            label={tr.t('l7.forms.rating.shape.label')}
                            value={inputs.shape || 'stars'}
                            onChange={(e) => setInputs({ ...inputs, shape: e.target.value })}
                          >
                            <option value="stars">{tr.t('l7.forms.rating.shape.stars')}</option>
                            <option value="numbers">{tr.t('l7.forms.rating.shape.numbers')}</option>
                            <option value="bar">{tr.t('l7.forms.rating.shape.bar')}</option>
                          </SelectField>
                          <TextField
                            label={tr.t('l7.forms.rating.low.label')}
                            maxLength={40}
                            value={inputs.lowLabel}
                            onChange={(e) => setInputs({ ...inputs, lowLabel: e.target.value })}
                          />
                          <TextField
                            label={tr.t('l7.forms.rating.high.label')}
                            maxLength={40}
                            value={inputs.highLabel}
                            onChange={(e) => setInputs({ ...inputs, highLabel: e.target.value })}
                          />
                          {/* RSF-002 rule 1: what this field is not. */}
                          <p className="text-xs text-tertiary">
                            {tr.t('l7.forms.rating.not.recommend')}
                          </p>
                        </>
                      ) : null}
                    </>
                  ) : null}
                  {f.propertyType === 'multi_select' ? (
                    <TextField
                      label={tr.t('s4.el.forms.fields.mostOptions')}
                      type="number"
                      min={1}
                      value={inputs.maxOptions}
                      onChange={(e) => setInputs({ ...inputs, maxOptions: e.target.value })}
                    />
                  ) : null}
                  <Button type="submit" loading={busy}>
                    {tr.t('s4.el.forms.fields.save')}
                  </Button>
                </form>
              ) : null}
            </li>
          )
        })}
      </ol>

      {/* QIM-001: paste one question per line, see what the paste proposes,
          then confirm. The preview is the product: a paste that guessed wrong
          and committed would be a cleanup chore dressed as a feature. */}
      <GlassPanel as="section" radius={18} className="space-y-3 p-4" aria-labelledby="fe-paste">
        <h3 id="fe-paste" className="font-semibold">
          {tr.t('l7.forms.paste.title')}
        </h3>
        <TextArea
          label={tr.t('l7.forms.paste.label')}
          hint={tr.t('l7.forms.paste.hint')}
          value={pasted}
          onChange={(e) => {
            setPasted(e.target.value)
            setProposals(null)
            setPasteNote('')
          }}
        />
        <Button
          variant="secondary"
          disabled={busy || pasted.trim() === ''}
          onClick={() => {
            // The guess is local string work and stays local (QIM-002): the
            // owner's question list is their content, not training data.
            const out = proposeFieldsFromPaste(pasted, { remaining: free.length })
            setProposals(out.proposals)
            setPasteNote(
              tr.t('l7.forms.paste.preview', {
                count: out.proposals.length,
                dropped: out.dropped,
                overflow: out.overflow,
              }),
            )
          }}
        >
          {tr.t('l7.forms.paste.propose')}
        </Button>
        {pasteNote ? (
          <p className="text-sm text-tertiary" dir="auto">
            {pasteNote}
          </p>
        ) : null}
        {proposals && proposals.length > 0 ? (
          <div className="space-y-2">
            <ul className="space-y-2">
              {proposals.map((p, i) => (
                <li key={`${p.line}-${i}`} className="flex flex-wrap items-center gap-2">
                  <TextField
                    label={tr.t('l7.forms.paste.row', { line: String(p.line) })}
                    value={p.title}
                    dir="auto"
                    onChange={(e) =>
                      setProposals((cur) =>
                        (cur ?? []).map((row, j) =>
                          j === i ? { ...row, title: e.target.value } : row,
                        ),
                      )
                    }
                  />
                  {/* The type is advice, not a promise: the field takes its
                      type from the database property it is paired with. */}
                  <span className="text-xs text-tertiary">
                    {p.guessed
                      ? tr.t('l7.forms.paste.guessed', { type: p.type })
                      : tr.t('l7.forms.paste.obvious', { type: p.type })}
                  </span>
                </li>
              ))}
            </ul>
            <Button
              disabled={busy}
              onClick={() =>
                void run(
                  async () => {
                    // Paired in order with the properties still free: the
                    // paste proposes labels, the database supplies the types.
                    const pool = [...free]
                    for (const p of proposals) {
                      const property = pool.shift()
                      if (!property) break
                      await apiSend(`/api/forms/${formId}/fields`, 'POST', {
                        propertyId: property.id,
                        propertyType: property.type,
                        label: p.title.trim() || property.name,
                        required: false,
                      })
                    }
                  },
                  tr.t('l7.forms.paste.added', { count: proposals.length }),
                ).then((ok) => {
                  if (ok) {
                    setPasted('')
                    setProposals(null)
                    setPasteNote('')
                  }
                })
              }
            >
              {tr.t('l7.forms.paste.confirm', { count: proposals.length })}
            </Button>
          </div>
        ) : null}
      </GlassPanel>

      <FormPrefillLinkBuilder
        fields={fields}
        properties={properties}
        publicId={publicId}
        loading={!loaded}
        error={loadError != null}
        locale={locale}
      />

      <form
        className="panel space-y-3"
        aria-labelledby="fe-add"
        onSubmit={(e) => {
          e.preventDefault()
          if (!chosen) return
          void run(
            () =>
              apiSend(`/api/forms/${formId}/fields`, 'POST', {
                propertyId: chosen.id,
                propertyType: chosen.type,
                label: (newLabel || chosen.name).trim(),
                required: newRequired,
              }),
            'Field added.',
          ).then((ok) => {
            if (ok) {
              setNewLabel('')
              setNewRequired(false)
              setPropertyId('')
            }
          })
        }}
      >
        <h3 id="fe-add" className="font-semibold">
          {tr.t('s4.el.forms.fields.addOne')}
        </h3>
        {free.length === 0 ? (
          <p>{tr.t('s4.el.forms.fields.allOnForm')}</p>
        ) : (
          <>
            <SelectField
              label="Property"
              value={chosen?.id ?? ''}
              onChange={(e) => {
                setPropertyId(e.target.value)
                setNewLabel('')
              }}
            >
              {free.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.type})
                </option>
              ))}
            </SelectField>
            <TextField
              label="Label"
              value={newLabel}
              placeholder={chosen?.name}
              maxLength={200}
              onChange={(e) => setNewLabel(e.target.value)}
              hint={tr.t('s4.el.forms.fields.nameHint')}
            />
            <Toggle checked={newRequired} onChange={setNewRequired} label="Required" />
            <Button type="submit" loading={busy}>
              {tr.t('s4.el.forms.fields.add')}
            </Button>
          </>
        )}
      </form>
    </section>
  )
}

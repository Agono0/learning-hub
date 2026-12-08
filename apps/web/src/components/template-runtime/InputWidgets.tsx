import React, { useId } from 'react'
import {
  isInputKind,
  normalizeInput,
  parseLines,
  toggleEntry,
  type InputKind,
} from '@learning-hub/core/template-runtime'
import './template-runtime-lane-catalogs'

export interface InputBinding {
  /** Learner values by node id. */
  values: Record<string, unknown>
  /** Absent in the builder's edit view: the widget then draws read only. */
  onChange?: (nodeId: string, value: unknown) => void
}

type T = (key: string, values?: Record<string, string | number>) => string

const field =
  'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-strong dark:border-(--hub-border) dark:bg-(--hub-sunken)'

/**
 * The learner facing input widgets (VTB-310 rule 5). Values are learner owned: the widget shows the
 * stored value checked against its current props, and writes back only through `onChange`.
 */
export function InputWidget({
  nodeId,
  kind,
  props,
  inputs,
  t,
}: {
  nodeId: string
  kind: string
  /** Props with defaults applied (and bindings resolved). */
  props: (name: string) => unknown
  inputs?: InputBinding
  t: T
}) {
  const uid = useId()
  if (!isInputKind(kind)) return null
  const k: InputKind = kind
  const live = !!inputs?.onChange
  const raw = inputs?.values[nodeId]
  const allProps: Record<string, unknown> = {}
  for (const name of ['prompt', 'maxLength', 'items', 'options', 'multiple', 'max'])
    allProps[name] = props(name)
  const value = raw === undefined ? undefined : normalizeInput(k, allProps, raw)
  const set = (v: unknown) => inputs?.onChange?.(nodeId, v)
  const hint = !live ? (
    <p className="text-xs text-tertiary" data-testid="input-preview-only">
      {t('template.input.previewOnly')}
    </p>
  ) : null

  if (k === 'noteField' || k === 'reflectionPrompt') {
    const limit = props('maxLength') as number
    const text = typeof value === 'string' ? value : ''
    return (
      <div className="space-y-1.5" data-testid={`input-${k}`}>
        <label htmlFor={`${uid}-t`} dir="auto" className="block text-sm font-medium text-strong">
          {props('prompt') as string}
        </label>
        <textarea
          id={`${uid}-t`}
          dir="auto"
          rows={k === 'noteField' ? 4 : 3}
          maxLength={limit}
          disabled={!live}
          value={text}
          placeholder={k === 'noteField' ? (props('placeholder') as string) : undefined}
          onChange={(e) => set(e.target.value.slice(0, limit))}
          className={field}
        />
        {live && (
          <div className="text-end text-xs tabular-nums text-tertiary">
            {t('template.input.counter', { used: text.length, limit })}
          </div>
        )}
        {hint}
      </div>
    )
  }

  if (k === 'checklist') {
    const items = parseLines(props('items') as string)
    const done = Array.isArray(value) ? (value as string[]) : []
    return (
      <fieldset className="space-y-1.5" data-testid="input-checklist">
        <legend dir="auto" className="text-sm font-medium text-strong">
          {props('caption') as string}
        </legend>
        {items.length === 0 ? (
          <p className="text-sm text-tertiary">{t('template.input.none')}</p>
        ) : (
          <>
            <ul className="space-y-1">
              {items.map((item) => (
                <li key={item}>
                  <label
                    dir="auto"
                    className="flex items-center gap-2 text-sm text-body py-0.5 [@media(pointer:coarse)]:min-h-11"
                  >
                    <input
                      type="checkbox"
                      disabled={!live}
                      checked={done.includes(item)}
                      onChange={() => set(toggleEntry(done, item, true))}
                    />
                    <span>{item}</span>
                  </label>
                </li>
              ))}
            </ul>
            {live && (
              <div className="text-xs tabular-nums text-tertiary">
                {t('template.input.checked', { done: done.length, total: items.length })}
              </div>
            )}
          </>
        )}
        {hint}
      </fieldset>
    )
  }

  if (k === 'choice') {
    const options = parseLines(props('options') as string)
    const multiple = props('multiple') as boolean
    const chosen = Array.isArray(value) ? (value as string[]) : []
    return (
      <fieldset className="space-y-1.5" data-testid="input-choice">
        <legend dir="auto" className="text-sm font-medium text-strong">
          {props('question') as string}
        </legend>
        {options.length === 0 ? (
          <p className="text-sm text-tertiary">{t('template.input.none')}</p>
        ) : (
          <ul className="space-y-1">
            {options.map((o) => (
              <li key={o}>
                <label dir="auto" className="flex items-center gap-2 text-sm text-body">
                  <input
                    type={multiple ? 'checkbox' : 'radio'}
                    name={`${uid}-c`}
                    disabled={!live}
                    checked={chosen.includes(o)}
                    onChange={() => set(toggleEntry(chosen, o, multiple))}
                  />
                  <span>{o}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {hint}
      </fieldset>
    )
  }

  // confidenceRating
  const max = props('max') as number
  const rating = typeof value === 'number' ? value : undefined
  return (
    <div className="space-y-1.5" data-testid="input-confidenceRating">
      <div id={`${uid}-l`} dir="auto" className="text-sm font-medium text-strong">
        {props('caption') as string}
      </div>
      <div role="radiogroup" aria-labelledby={`${uid}-l`} className="flex flex-wrap gap-1.5">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={t('template.input.rate', { value: n, max })}
            disabled={!live}
            onClick={() => set(rating === n ? undefined : n)}
            className={
              'h-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-9 rounded-xl border text-sm tabular-nums ' +
              (rating === n
                ? 'border-(--ac-strong) bg-(--ac-strong) text-white'
                : 'border-neutral-300 text-body dark:border-(--hub-border)')
            }
          >
            {n}
          </button>
        ))}
      </div>
      {hint}
    </div>
  )
}

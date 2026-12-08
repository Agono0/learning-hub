'use client'

import React, {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cx } from './cx'
import { TemporalInput } from '@/components/ui/temporal-input'

interface FieldChrome {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  className?: string
  /** Localized visible required wording; no locale or settings dependency. */
  requiredLabel?: ReactNode
}
interface ControlIdentity {
  id?: string
  required?: boolean
  'aria-describedby'?: string
  'aria-invalid'?: InputHTMLAttributes<HTMLInputElement>['aria-invalid']
  'aria-required'?: InputHTMLAttributes<HTMLInputElement>['aria-required']
}

/** Compose, rather than overwrite, caller descriptions. The label always uses the control ID. */
function Field({
  label,
  hint,
  error,
  className,
  requiredLabel = 'required',
  id: suppliedId,
  required,
  'aria-describedby': external,
  'aria-invalid': invalid,
  'aria-required': ariaRequired,
  render,
}: FieldChrome & ControlIdentity & { render: (attrs: ControlIdentity) => ReactNode }) {
  const generated = useId()
  const id = suppliedId ?? generated
  const hasHint = hint !== undefined && hint !== null && hint !== false && hint !== ''
  const hasError = error !== undefined && error !== null && error !== false && error !== ''
  const describedBy =
    [
      ...new Set(
        [external, hasHint ? `${id}-hint` : '', hasError ? `${id}-error` : '']
          .filter(Boolean)
          .join(' ')
          .split(/\s+/)
          .filter(Boolean),
      ),
    ].join(' ') || undefined
  return (
    <div className={cx('space-y-1', className)}>
      <label htmlFor={id} className="label block">
        {label}
        {required && <span> ({requiredLabel})</span>}
      </label>
      {render({
        id,
        required,
        'aria-describedby': describedBy,
        'aria-invalid': hasError ? true : invalid,
        'aria-required': required ? true : ariaRequired,
      })}
      {hasHint && (
        <p id={`${id}-hint`} dir="auto" className="text-xs text-tertiary">
          {hint}
        </p>
      )}
      {hasError && (
        <p id={`${id}-error`} role="alert" dir="auto" className="text-xs text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}

/** Labelled free-text input. Explicit direction wins; browser auto follows the entered text. */
export function TextField({
  label,
  hint,
  error,
  className,
  requiredLabel,
  id,
  required,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-required': ariaRequired,
  ...input
}: FieldChrome & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field
      {...{ label, hint, error, className, requiredLabel, id, required }}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      aria-required={ariaRequired}
      render={(attrs) =>
        input.type === 'date' ||
        input.type === 'time' ||
        input.type === 'datetime-local' ||
        input.type === 'month' ||
        input.type === 'week' ? (
          <TemporalInput className="input" dir="auto" {...input} type={input.type} {...attrs} />
        ) : (
          <input className="input" dir="auto" {...input} {...attrs} />
        )
      }
    />
  )
}
/** Labelled multiline input with the same identity and description contract. */
export function TextArea({
  label,
  hint,
  error,
  className,
  requiredLabel,
  id,
  required,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-required': ariaRequired,
  ...area
}: FieldChrome & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field
      {...{ label, hint, error, className, requiredLabel, id, required }}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      aria-required={ariaRequired}
      render={(attrs) => <textarea className="input min-h-24" dir="auto" {...area} {...attrs} />}
    />
  )
}
/** Labelled native select; inherits interface direction rather than inferring from its value. */
export function SelectField({
  label,
  hint,
  error,
  className,
  requiredLabel,
  id,
  required,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-required': ariaRequired,
  children,
  ...select
}: FieldChrome & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field
      {...{ label, hint, error, className, requiredLabel, id, required }}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      aria-required={ariaRequired}
      render={(attrs) => (
        <select className="input" {...select} {...attrs}>
          {children}
        </select>
      )}
    />
  )
}

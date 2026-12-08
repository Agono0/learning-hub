'use client'

/**
 * A native date, time, datetime-local or month input that does not print a Latin format pattern
 * ("mm/dd/yyyy", "--:-- --") inside an Arabic screen.
 *
 * Why: the pattern a native control draws comes from the browser's own UI language, not from the
 * page's `lang` or from the app's language setting, and nothing on the element changes it
 * (measured in Chromium: `lang="ar"` on the input and an `ar-EG` browser locale both still draw
 * mm/dd/yyyy). A reader who chose Arabic in the app on an English browser therefore got an English
 * pattern in an Arabic form.
 *
 * What this does: in Arabic, while the control is empty and not focused, the native pattern text is
 * made transparent (globals.css, `data-temporal-idle`) and a short Arabic prompt is drawn in its
 * place. It does not name an order: the order of day, month and year is the browser's, so a prompt
 * that said "day/month/year" could be wrong. The field is still the native control, so its value is
 * still ISO (yyyy-mm-dd, hh:mm), its picker, min, max, step, required and onChange are untouched,
 * and once the reader focuses it the native editor shows as before. In every other language it
 * renders exactly the `<input>` it was given.
 */
import { forwardRef, useState, type ChangeEvent, type InputHTMLAttributes } from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

const TEMPORAL_TYPES = ['date', 'time', 'datetime-local', 'month', 'week'] as const
type TemporalType = (typeof TEMPORAL_TYPES)[number]

/**
 * Whether a native input's `type` is one this component accepts.
 *
 * A chain of `===` comparisons is not a guard: `HTMLInputTypeAttribute` ends in `(string & {})`, so
 * narrowing through five literals leaves the escape hatch in the type and `TemporalInputProps.type`,
 * which is exactly the five, rejects it. This is the guard, and the type is derived from the list so
 * the two cannot drift.
 */
export function isTemporalType(value: string | undefined): value is TemporalType {
  return typeof value === 'string' && (TEMPORAL_TYPES as readonly string[]).includes(value)
}

const HINT_KEY: Record<TemporalType, string> = {
  date: 'ui.temporal.date',
  time: 'ui.temporal.time',
  'datetime-local': 'ui.temporal.datetime',
  month: 'ui.temporal.month',
  week: 'ui.temporal.week',
}

export type TemporalInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  type: TemporalType
}

export const TemporalInput = forwardRef<HTMLInputElement, TemporalInputProps>(
  function TemporalInput(props, ref) {
    const locale = useStoredSetting<string>('language.locale')
    const { t } = useAppTranslator(locale)
    const [focused, setFocused] = useState(false)
    const [typed, setTyped] = useState(() => String(props.defaultValue ?? ''))
    if (!locale.toLowerCase().startsWith('ar')) return <input {...props} ref={ref} />

    const { onChange, onFocus, onBlur, className, ...rest } = props
    const current = props.value !== undefined ? String(props.value) : typed
    const idle = current === '' && !focused
    return (
      <span className="relative flex min-w-0">
        <input
          {...rest}
          ref={ref}
          className={`${className ?? ''} min-w-0 flex-1`}
          data-temporal-idle={idle ? '' : undefined}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            setTyped(event.target.value)
            onChange?.(event)
          }}
          onFocus={(event) => {
            setFocused(true)
            onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            onBlur?.(event)
          }}
        />
        <span className="temporal-hint pointer-events-none absolute inset-y-0 start-0 items-center pe-2 ps-7 text-faint">
          {t(HINT_KEY[props.type])}
        </span>
      </span>
    )
  },
)

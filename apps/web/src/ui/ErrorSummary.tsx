'use client'

import React, { useEffect, useId, useRef, type ReactNode } from 'react'
export interface ErrorSummaryProps {
  errors: { fieldId: string; message: string }[]
  /** Callers supply localized count-first wording, for example '2 errors'. */
  title: ReactNode
  /** Increment only after a failed submit. Editing errors does not steal focus. */
  attempt: number
}
/** Submit-time focus boundary, not an alert per keystroke or a network submission helper. */
export function ErrorSummary({ errors, title, attempt }: ErrorSummaryProps) {
  const heading = useId()
  const ref = useRef<HTMLDivElement>(null)
  const lastAttempt = useRef(0)
  useEffect(() => {
    if (attempt > 0 && attempt !== lastAttempt.current) ref.current?.focus()
    lastAttempt.current = attempt
  }, [attempt])
  if (!errors.length) return null
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="region"
      aria-labelledby={heading}
      className="panel space-y-2 focus-visible:ring-2 focus-visible:ring-(--ac-strong)"
    >
      <h2 id={heading} className="font-semibold">
        {title}
      </h2>
      <ul className="list-inside list-disc">
        {errors.map(({ fieldId, message }, index) => (
          <li key={`${fieldId}:${index}`}>
            <a
              className="underline"
              href={`#${encodeURIComponent(fieldId)}`}
              onClick={(event) => {
                const target = document.getElementById(fieldId)
                if (target) {
                  event.preventDefault()
                  target.focus()
                  target.scrollIntoView({ block: 'nearest' })
                }
              }}
            >
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

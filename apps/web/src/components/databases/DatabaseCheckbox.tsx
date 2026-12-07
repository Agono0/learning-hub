'use client'
import React from 'react'

/**
 * A select checkbox that reads as a checkbox on the hub's surfaces. The native control draws as a
 * flat filled square here, with no tick and no white inside, so the box, the tick and the dash are
 * drawn explicitly and follow the theme's accent. Indeterminate is a prop as well as the DOM flag,
 * because an appearance-none box shows nothing for it on its own.
 */
const TICK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5 6.5 11.5 12.5 5' fill='none' stroke='white' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")"
const DASH =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 8h8' fill='none' stroke='white' stroke-width='2.2' stroke-linecap='round'/%3E%3C/svg%3E\")"

export function DatabaseCheckbox({
  checked,
  mixed = false,
  className = '',
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & {
  mixed?: boolean
  ref?: React.Ref<HTMLInputElement>
}) {
  const on = Boolean(checked) || mixed
  return (
    <label
      className={`inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 ${className} py-0.5 [@media(pointer:coarse)]:min-h-11`}
    >
      <input
        type="checkbox"
        checked={Boolean(checked)}
        // The DOM flag as well as the dash: assistive tech reads a checkbox as mixed from this, and
        // an appearance-none box paints nothing for it on its own.
        ref={(node) => {
          if (node) node.indeterminate = mixed
        }}
        className={`h-5 w-5 shrink-0 cursor-pointer appearance-none rounded-[4px] border border-neutral-400 bg-white bg-center bg-no-repeat align-middle dark:border-neutral-500 dark:bg-neutral-900`}
        style={
          on
            ? {
                backgroundColor: 'var(--ac-strong, #2563eb)',
                borderColor: 'var(--ac-strong, #2563eb)',
                backgroundImage: mixed ? DASH : TICK,
              }
            : undefined
        }
        {...rest}
      />
    </label>
  )
}

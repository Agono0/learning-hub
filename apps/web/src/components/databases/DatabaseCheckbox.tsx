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
  const ring = React.useRef<HTMLLabelElement | null>(null)
  return (
    <label
      ref={ring}
      className={`inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 ${className} py-0.5 [@media(pointer:coarse)]:min-h-11`}
      // A click that lands on the ring around the box is forwarded to the input by the browser, and
      // whether that forwarded click carries the modifier keys is the browser's business. Shift-click
      // is how a range is selected (DatabaseTable, DatabaseList, DatabaseGallery), so a forwarded
      // click that loses `shiftKey` turns a range into one row, silently. Forwarding it here, with the
      // keys copied, makes the ring behave the same in every engine instead of depending on that.
      // A click on the box itself is left alone: it is the input's own click, keys and all.
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        const input = ring.current?.querySelector('input')
        if (!input) return
        input.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            shiftKey: event.shiftKey,
            ctrlKey: event.ctrlKey,
            metaKey: event.metaKey,
            altKey: event.altKey,
          }),
        )
      }}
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

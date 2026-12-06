'use client'

/**
 * One block on a page that takes a selection (DSG-15400). A plain press selects it, a ctrl, cmd or
 * shift press adds it, and Space toggles it from the keyboard. A selected block gets a soft ring
 * and nothing else changes. The page marks nothing a person did not pick and says nothing about
 * the selection.
 */
import React from 'react'
import { cx } from '@/ui/cx'

export function SelectableBlock({
  id,
  selected,
  editable,
  onSelect,
  children,
}: {
  id: string
  selected: boolean
  editable: boolean
  onSelect: (id: string, extend: boolean) => void
  children: React.ReactNode
}) {
  return (
    <div
      role="button"
      data-selectable-block={id}
      data-selected={selected ? 'true' : undefined}
      tabIndex={editable ? 0 : undefined}
      aria-selected={editable ? selected : undefined}
      onClick={(event) => {
        if (!editable) return
        onSelect(id, event.shiftKey || event.metaKey || event.ctrlKey)
      }}
      onKeyDown={(event) => {
        if (!editable || event.target !== event.currentTarget) return
        if (event.key === ' ') {
          event.preventDefault()
          onSelect(id, true)
        }
      }}
      className={cx(
        'rounded-2xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)',
        'focus-visible:ring-2 focus-visible:ring-(--ac-mid)',
        selected && 'bg-(--ac-mid)/10 ring-2 ring-(--ac-mid)/60',
      )}
    >
      {children}
    </div>
  )
}

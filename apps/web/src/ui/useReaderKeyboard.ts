'use client'

/**
 * The reader's keydown wiring (spec 18/07 RAX-001).
 *
 * The model is pure (`@/lib/reader-keys`); this is the one place a DOM event becomes a command. It listens on
 * the focusable reader region, not on the document, so the reader's `j` never fights the task list's, and it
 * asks the model whether the press belongs to a field or to the browser before it does anything.
 */
import { useEffect, type RefObject } from 'react'
import { comboFromEvent } from '@learning-hub/core/tasks/shortcuts'
import { readerCommandFor, readerKeyIgnored, type ReaderCommand } from '@/lib/reader-keys'

export function useReaderKeyboard(
  regionRef: RefObject<HTMLElement | null>,
  onCommand: (command: ReaderCommand) => void,
  viewportPx: () => number,
): void {
  useEffect(() => {
    const node = regionRef.current
    if (!node) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (readerKeyIgnored(event.target as HTMLElement | null, event)) return
      const combo = comboFromEvent(event)
      if (combo === null) return
      const command = readerCommandFor(combo, viewportPx())
      if (command === null) return
      event.preventDefault()
      onCommand(command)
    }
    node.addEventListener('keydown', onKeyDown)
    return () => node.removeEventListener('keydown', onKeyDown)
  }, [regionRef, onCommand, viewportPx])
}

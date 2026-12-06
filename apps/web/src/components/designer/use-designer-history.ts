'use client'

/**
 * Settings history for the designer (DSG-607): a save becomes one entry, undo and redo move the
 * config back and forth, and each move leaves an announcement naming the widget and the field
 * count. The stack is the same one other edits use, so it keeps fifty entries.
 */
import { useCallback, useState } from 'react'
import {
  emptyHistory,
  entryLabel,
  makeConfigEntry,
  pushEntry,
  redoEntry,
  undoAnnouncement,
  undoEntry,
  type ConfigEntry,
  type HistoryStack,
} from '@learning-hub/core/designer/history-config'
import type { MessageParams } from '@learning-hub/core/i18n/index'

export interface Announcement {
  key: string
  params: MessageParams
}

export function useDesignerHistory() {
  const [stack, setStack] = useState<HistoryStack>(emptyHistory)
  const [announcement, setAnnouncement] = useState<Announcement | null>(null)

  const save = useCallback(
    (input: {
      widgetId: string
      widgetTitle: string
      before: Record<string, unknown>
      after: Record<string, unknown>
      bindingKeys?: readonly string[]
    }): ConfigEntry | null => {
      const entry = makeConfigEntry(input)
      if (!entry) return null
      setStack((current) => pushEntry(current, entry))
      return entry
    },
    [],
  )

  const undo = useCallback((): Record<string, unknown> | null => {
    let restored: Record<string, unknown> | null = null
    setStack((current) => {
      const result = undoEntry(current)
      if (!result.entry) return current
      restored = result.config
      setAnnouncement(undoAnnouncement(result.entry))
      return result.stack
    })
    return restored
  }, [])

  const redo = useCallback((): Record<string, unknown> | null => {
    let restored: Record<string, unknown> | null = null
    setStack((current) => {
      const result = redoEntry(current)
      if (!result.entry) return current
      restored = result.config
      return result.stack
    })
    return restored
  }, [])

  const last = stack.entries[stack.entries.length - 1]
  return {
    canUndo: stack.entries.length > 0,
    canRedo: stack.redo.length > 0,
    lastLabel: last ? entryLabel(last) : null,
    announcement,
    save,
    undo,
    redo,
  }
}

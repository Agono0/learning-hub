'use client'

/**
 * The add-a-block shortcut on a page (DSG-15300..15304). It answers to the binding in the person's
 * own shortcut settings, adds one plain text block per press under the block they are on, and does
 * nothing while they are typing inside a block, composing a letter, inside a code block or a table
 * cell, or on a page they cannot edit.
 */
import { useEffect } from 'react'
import {
  ADD_BLOCK_BINDING,
  addBlockTarget,
  type AddBlockTarget,
  type ShortcutFocus,
} from '@learning-hub/core/pages/add-block-shortcut'
import { resolveShortcut, type ShortcutOverrides } from '@learning-hub/core/tasks/shortcuts'
import { useStoredSetting } from '@/lib/settings-store'

function focusOf(node: Element | null): ShortcutFocus {
  if (!node) return 'page'
  if (node.closest('[data-code-block]')) return 'code'
  if (node.closest('[role="cell"], [data-table-cell]')) return 'cell'
  if (
    node instanceof HTMLTextAreaElement ||
    node instanceof HTMLInputElement ||
    (node instanceof HTMLElement && node.isContentEditable)
  ) {
    return 'text'
  }
  return 'page'
}

function caretAtStart(node: Element | null): boolean {
  if (!(node instanceof HTMLElement)) return false
  if (node instanceof HTMLTextAreaElement || node instanceof HTMLInputElement) {
    return node.selectionStart === 0
  }
  const selection = node.ownerDocument.getSelection()
  if (!selection || selection.rangeCount === 0) return false
  const range = selection.getRangeAt(0)
  return range.startOffset === 0 && range.collapsed
}

export function useAddBlockShortcut({
  overrides,
  editable,
  blockCount,
  currentId,
  currentIndex,
  onAdd,
}: {
  overrides: ShortcutOverrides
  editable: boolean
  blockCount: number
  currentId: string | null
  currentIndex: number
  onAdd: (target: AddBlockTarget) => void
}) {
  // The switch on the settings page: off means no shortcut of the map fires,
  // including this one. It was written by the page and read by nothing.
  const shortcutsEnabled = useStoredSetting<boolean>('shortcuts.enabled')

  useEffect(() => {
    if (!shortcutsEnabled) return
    function onKeyDown(event: KeyboardEvent) {
      if (resolveShortcut(event, overrides) !== ADD_BLOCK_BINDING) return
      // One press is one block: a held key adds nothing more.
      if (event.repeat) return
      const node = document.activeElement
      const target = addBlockTarget({
        editable,
        blockCount,
        currentId,
        currentIndex,
        focus: focusOf(node),
        caretAtStart: caretAtStart(node),
        composing: event.isComposing,
      })
      if (target === null) return
      event.preventDefault()
      onAdd(target)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shortcutsEnabled, overrides, editable, blockCount, currentId, currentIndex, onAdd])
}

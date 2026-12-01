'use client'

/**
 * The config draft behind an open settings panel (DSG-603). The hook owns the debounce for text
 * edits and hands the panel the previewed config, so the widget redraws on the draft and the
 * stored config only changes on Save. Closing without saving cancels back to what is stored.
 */
import { useCallback, useEffect, useReducer, useRef } from 'react'
import {
  PREVIEW_DELAY_MS,
  changedKeys,
  createDraft,
  draftReducer,
  isDirty,
  previewDelayFor,
} from '@learning-hub/core/designer/config-draft'

export function useConfigDraft(
  saved: Record<string, unknown>,
  options: { deferredKeys?: readonly string[] } = {},
) {
  const deferred = options.deferredKeys
  const [state, dispatch] = useReducer(draftReducer, undefined, () =>
    createDraft(saved, { deferredKeys: deferred }),
  )
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!state.pendingPreview) return
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => dispatch({ kind: 'preview-due' }), PREVIEW_DELAY_MS)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [state.pendingPreview, state.draft])

  const set = useCallback((key: string, value: unknown, type: string) => {
    dispatch({ kind: 'set', key, value, previewDelay: previewDelayFor(type) })
  }, [])
  const resetField = useCallback((key: string, value: unknown) => {
    dispatch({ kind: 'reset-field', key, value })
  }, [])
  const resetAll = useCallback((defaults: Record<string, unknown>) => {
    dispatch({ kind: 'reset-all', defaults })
  }, [])
  const undo = useCallback(() => dispatch({ kind: 'undo' }), [])
  const cancel = useCallback(() => dispatch({ kind: 'cancel' }), [])
  const commit = useCallback(() => dispatch({ kind: 'commit' }), [])

  return {
    draft: state.draft,
    previewed: state.previewed,
    dirty: isDirty(state),
    changed: changedKeys(state),
    canUndo: state.history.length > 0,
    set,
    resetField,
    resetAll,
    undo,
    cancel,
    commit,
  }
}

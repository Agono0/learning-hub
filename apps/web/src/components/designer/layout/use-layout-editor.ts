'use client'

/**
 * Layout data for the designer: the saved page-surface layouts, the one that is open, and the save
 * that carries the `updatedAt` the server sent so a stale editor cannot overwrite a newer layout.
 *
 * The layout document is the one `/api/layouts` already stores and the dashboard already edits; this
 * hook adds nothing to the shape, it only reads and writes it.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { LayoutDoc } from '@learning-hub/core/layout-engine'
import { apiGet, apiSend } from '@/lib/transport'
import { writeFailureText } from '@/lib/write-failure'

export interface LayoutRow {
  id: string
  name: string
  updatedAt?: string
}

export function useLayoutEditor(layoutId: string | null) {
  const [layouts, setLayouts] = useState<LayoutRow[]>([])
  const [doc, setDoc] = useState<LayoutDoc | null>(null)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // A write that failed keeps its sentence; the two reads keep their errors, so the editor can
  // offer the read that failed. A hook that flattens them to a string cannot be retried: the loader
  // is gone by the time anything renders.
  const [error, setError] = useState<string | null>(null)
  const [listError, setListError] = useState<unknown>(null)
  const [docError, setDocError] = useState<unknown>(null)
  const [saving, setSaving] = useState(false)
  const mounted = useRef(true)
  const docRun = useRef(0)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const loadList = useCallback(async () => {
    try {
      const result = await apiGet<{ layouts: LayoutRow[] }>('/api/layouts?surface=page')
      if (!mounted.current) return
      setLayouts(result.layouts ?? [])
      setListError(null)
    } catch (cause) {
      if (mounted.current) setListError(cause)
    }
  }, [])

  const loadDoc = useCallback(async () => {
    if (!layoutId) {
      setDoc(null)
      setUpdatedAt(null)
      setDocError(null)
      setLoading(false)
      return
    }
    const run = ++docRun.current
    setLoading(true)
    setDocError(null)
    try {
      const result = await apiGet<{ doc: LayoutDoc; updatedAt: string }>(
        `/api/layouts?id=${encodeURIComponent(layoutId)}`,
      )
      if (docRun.current !== run) return
      setDoc(result.doc)
      setUpdatedAt(result.updatedAt)
    } catch (cause) {
      if (docRun.current === run) setDocError(cause)
    } finally {
      if (docRun.current === run) setLoading(false)
    }
  }, [layoutId])

  useEffect(() => {
    void loadList()
  }, [loadList])

  useEffect(() => {
    void loadDoc()
  }, [loadDoc])

  const save = useCallback(
    async (next: LayoutDoc) => {
      if (!layoutId) return
      setSaving(true)
      setError(null)
      try {
        const result = await apiSend<{ doc: LayoutDoc; updatedAt: string }>(
          '/api/layouts',
          'POST',
          {
            action: 'save',
            id: layoutId,
            doc: next,
            expectedUpdatedAt: updatedAt ?? undefined,
          },
        )
        if (!mounted.current) return
        setDoc(result.doc)
        setUpdatedAt(result.updatedAt)
      } catch (cause) {
        if (mounted.current) {
          setError(writeFailureText(cause, 'failure.what.change'))
        }
      } finally {
        if (mounted.current) setSaving(false)
      }
    },
    [layoutId, updatedAt],
  )

  const create = useCallback(
    async (name: string) => {
      setError(null)
      try {
        const result = await apiSend<{ doc: LayoutDoc; updatedAt: string }>(
          '/api/layouts',
          'POST',
          { action: 'create', doc: { name } },
        )
        await loadList()
        return result.doc
      } catch (cause) {
        if (mounted.current) {
          setError(writeFailureText(cause, 'failure.what.change'))
        }
        return null
      }
    },
    [loadList],
  )

  return {
    layouts,
    doc,
    updatedAt,
    loading,
    saving,
    /** A write that failed: the sentence the editor shows next to the save state. */
    error,
    /** The saved-layouts read and the open layout's read, each with the loader its retry calls. */
    listError,
    docError,
    reloadList: loadList,
    reloadDoc: loadDoc,
    save,
    create,
    reload: loadList,
  }
}

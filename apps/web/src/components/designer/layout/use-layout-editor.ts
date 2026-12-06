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
import { loadFailureText } from '@/lib/load-failure'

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
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const loadList = useCallback(async () => {
    try {
      const result = await apiGet<{ layouts: LayoutRow[] }>('/api/layouts?surface=page')
      if (mounted.current) setLayouts(result.layouts ?? [])
    } catch (cause) {
      if (mounted.current) setError(loadFailureText(cause, 'failure.what.this'))
    }
  }, [])

  useEffect(() => {
    void loadList()
  }, [loadList])

  useEffect(() => {
    if (!layoutId) {
      setDoc(null)
      setUpdatedAt(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    apiGet<{ doc: LayoutDoc; updatedAt: string }>(`/api/layouts?id=${encodeURIComponent(layoutId)}`)
      .then((result) => {
        if (cancelled) return
        setDoc(result.doc)
        setUpdatedAt(result.updatedAt)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(loadFailureText(cause, 'failure.what.this'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [layoutId])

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

  return { layouts, doc, updatedAt, loading, error, saving, save, create, reload: loadList }
}

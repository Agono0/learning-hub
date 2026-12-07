/**
 * The designer's layout hook keeps a failed read as an error and a loader, not as a sentence.
 *
 * #3953: a hook that flattens the failure to text has thrown away the two things a retry needs - the
 * error the classification reads and the request that failed. `useLayoutEditor` carried one string
 * for both reads and both writes, so `LayoutDesigner` could only print it. What this holds: each read
 * keeps its own error, the write line stays separate, and each retry re-runs the read that failed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'

const h = vi.hoisted(() => ({ failList: true, failDoc: true, listCalls: 0, docCalls: 0 }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      if (path.startsWith('/api/layouts?surface=page')) {
        h.listCalls += 1
        if (h.failList) throw new Error('list failed')
        return { layouts: [{ id: 'L1', name: 'Home' }] }
      }
      h.docCalls += 1
      if (h.failDoc) throw new Error('doc failed')
      return { doc: { items: [] }, updatedAt: '2026-12-07T00:00:00.000Z' }
    },
    apiSend: async () => ({}),
  }
})

import { useLayoutEditor } from '@/components/designer/layout/use-layout-editor'

beforeEach(() => {
  h.failList = true
  h.failDoc = true
  h.listCalls = 0
  h.docCalls = 0
})

afterEach(cleanup)

describe('useLayoutEditor on reads that failed', () => {
  it('keeps each read error apart from the write line, and retries the read that failed', async () => {
    const { result } = renderHook(() => useLayoutEditor('L1'))

    await waitFor(() => expect(result.current.listError).toBeInstanceOf(Error))
    await waitFor(() => expect(result.current.docError).toBeInstanceOf(Error))
    // A read that failed is not a write that failed: the save line stays empty.
    expect(result.current.error).toBeNull()

    const listCalls = h.listCalls
    const docCalls = h.docCalls
    h.failList = false
    h.failDoc = false

    await act(async () => {
      await result.current.reloadList()
    })
    expect(h.listCalls).toBe(listCalls + 1)
    expect(h.docCalls).toBe(docCalls)
    await waitFor(() => expect(result.current.listError).toBeNull())
    expect(result.current.layouts).toHaveLength(1)

    await act(async () => {
      await result.current.reloadDoc()
    })
    await waitFor(() => expect(result.current.docError).toBeNull())
  })
})

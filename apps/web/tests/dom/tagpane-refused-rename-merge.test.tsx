/**
 * /tags: a refused rename or merge must not close the dialog and reload as if it worked.
 *
 * Source-driven DOM test (jsdom), not a browser render. The PATCH answer is the handler's real
 * shapes: {ok:false,error:{code}} for a refusal and a schema 400 without `ok`.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const calls: { path: string; method: string }[] = []
let patchAnswer: unknown = { ok: false, error: { code: 'not_found' } }

vi.mock('@/lib/transport', () => ({
  hubFetch: vi.fn(async (path: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    calls.push({ path, method })
    if (method === 'PATCH') return { json: async () => patchAnswer }
    return {
      json: async () => ({
        tags: [
          { id: 't1', name: 'alpha', color: null, parentId: null, count: 1 },
          { id: 't2', name: 'beta', color: null, parentId: null, count: 0 },
        ],
      }),
    }
  }),
}))
;(globalThis as unknown as { React: typeof React }).React = React

import { TagPane } from '../../src/components/TagPane'

afterEach(() => {
  cleanup()
  calls.length = 0
})

async function openRename() {
  render(<TagPane />)
  await screen.findAllByText('alpha')
  fireEvent.click(screen.getAllByRole('button', { name: /rename/i })[0] as HTMLElement)
  const input = (await screen.findByRole('dialog')).querySelector('input') as HTMLInputElement
  fireEvent.change(input, { target: { value: 'gamma' } })
  return input
}

describe('TagPane rename refusal', () => {
  it('keeps the dialog and the typed value, says it failed, and does not reload', async () => {
    const input = await openRename()
    const listReads = calls.filter((c) => c.method === 'GET').length
    fireEvent.click(screen.getByRole('button', { name: /confirm/i }))
    await screen.findByRole('alert')
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(input.value).toBe('gamma')
    expect(calls.filter((c) => c.method === 'GET').length).toBe(listReads)
  })

  it('treats a schema refusal with no ok field as a refusal too', async () => {
    patchAnswer = { error: 'invalid' }
    const input = await openRename()
    fireEvent.click(screen.getByRole('button', { name: /confirm/i }))
    await screen.findByRole('alert')
    expect(input.value).toBe('gamma')
  })

  it('closes the dialog when the rename is accepted', async () => {
    patchAnswer = { ok: true, tag: {}, existing: false }
    await openRename()
    fireEvent.click(screen.getByRole('button', { name: /confirm/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('caps the rename input at the schema limit of 200', async () => {
    const input = await openRename()
    expect(input.maxLength).toBe(200)
  })
})

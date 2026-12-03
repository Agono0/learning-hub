/**
 * The designer's own print sheet (DSG-9500..9504) is reachable from the designer surface.
 *
 * The sheet was written beside the designer and nothing mounted it, so no person could reach it.
 * This test drives the real designer: it loads a page through the real transport seam (only
 * `fetch` is replaced) and then reads what the browser would put on paper. A sheet that renders
 * nowhere, a Print control that prints the editing surface instead of the sheet, or a sheet that
 * carries a hidden block all fail here.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Block } from '@learning-hub/core/blocks'
import { PageDesigner } from '../../src/components/pages/designer/PageDesigner'

const PAGE = {
  id: 'page-1',
  workspaceId: 'ws-1',
  parentId: null,
  kind: 'page',
  title: 'Week four',
  icon: null,
  cover: null,
  properties: {},
  position: 'a0',
  locked: false,
  width: null,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  deletedRootId: null,
}

function block(over: Partial<Block> & { id: string }): Block {
  return {
    pageId: 'page-1',
    parentId: null,
    type: 'text',
    props: {},
    text: [],
    position: 'a0',
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
    ...over,
  } as Block
}

const BLOCKS = [
  block({ id: 'b1', position: 'a0', text: [{ t: 'Paper reads the page words' }] }),
  block({
    id: 'b2',
    position: 'a1',
    props: { hidden: true },
    text: [{ t: 'A hidden line stays off the sheet' }],
  }),
]

/** The transport seam only ever reads a status, headers and the text body off a response. */
function reply(body: unknown): Response {
  return {
    status: 200,
    headers: {
      forEach: (fn: (value: string, key: string) => void) => fn('application/json', 'content-type'),
      get: () => 'application/json',
    },
    text: async () => JSON.stringify(body),
    arrayBuffer: async () => new ArrayBuffer(0),
  } as unknown as Response
}

let printSpy: ReturnType<typeof vi.fn>

beforeEach(() => {
  window.history.replaceState({}, '', '/pages/designer?workspaceId=ws-1&pageId=page-1')
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  printSpy = vi.fn()
  Object.defineProperty(window, 'print', { value: printSpy, configurable: true, writable: true })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown) => {
      const url = String(input)
      return url.includes('/blocks') ? reply({ blocks: BLOCKS }) : reply({ pages: [PAGE] })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

const sheet = () => document.querySelector('[data-designer-print-sheet]') as HTMLElement | null

async function mountDesigner() {
  render(<PageDesigner />)
  await waitFor(() => expect(sheet()).not.toBeNull())
  return sheet()!
}

describe('the designer reaches its print sheet', () => {
  it('stands the sheet under <body> with the page’s own words, and leaves a hidden block off', async () => {
    const printed = await mountDesigner()
    expect(printed.parentElement).toBe(document.body)
    expect(printed.textContent).toContain('Week four')
    expect(printed.textContent).toContain('Paper reads the page words')
    expect(printed.textContent).not.toContain('A hidden line stays off the sheet')
  })

  it('names the address the same page prints from again', async () => {
    const printed = await mountDesigner()
    const foot = printed.querySelector('[data-print-address]')
    expect(foot).not.toBeNull()
    expect(foot!.textContent).toContain('/pages/print?pageId=page-1')
    expect(foot!.textContent).toContain('workspaceId=ws-1')
  })

  it('prints from the designer’s own Print control, with the sheet already in the document', async () => {
    await mountDesigner()
    fireEvent.click(await screen.findByRole('button', { name: 'Print this page' }))
    expect(printSpy).toHaveBeenCalledTimes(1)
    expect(sheet()).not.toBeNull()
  })
})

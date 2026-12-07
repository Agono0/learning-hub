/**
 * The designer's block-kind picker names every kind in words (spec 06.01, DSG-11700).
 *
 * The picker builds each label from the registry: `t(`designer.kind.${spec.type}`)`. The key is
 * assembled at run time, so no literal scan finds it, and ten registered kinds had no catalog slot:
 * the person saw `designer.kind.video` where the word Video belongs. This test mounts the real
 * designer and reads the buttons the picker draws, so a kind added to the registry without its
 * words fails here, in English.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor, within } from '@testing-library/react'
import { BUILTIN_SPECS } from '@learning-hub/core/blocks'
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

beforeEach(() => {
  window.history.replaceState({}, '', '/pages/designer?workspaceId=ws-1&pageId=page-1')
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown) =>
      String(input).includes('/blocks') ? reply({ blocks: [] }) : reply({ pages: [PAGE] }),
    ),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

const WORDS: Record<string, string> = {
  column_list: 'Columns',
  column: 'Column',
  bookmark: 'Bookmark',
  video: 'Video',
  audio: 'Audio',
  pdf: 'PDF',
  file: 'File',
  embed: 'Embed',
  tabs: 'Tabs',
  tab: 'Tab',
}

describe('the designer kind picker, in words', () => {
  it('draws no registered kind as its key, and the ten media and layout kinds as their names', async () => {
    render(<PageDesigner />)
    const picker = await waitFor(() => {
      const el = document.querySelector('section.panel[aria-busy]') as HTMLElement | null
      expect(el).not.toBeNull()
      return el!
    })
    const labels = within(picker)
      .getAllByRole('button')
      .map((b) => b.querySelector('span')?.textContent?.trim() ?? '')
    expect(labels.length).toBeGreaterThanOrEqual(BUILTIN_SPECS.length)
    for (const label of labels) expect(label, label).not.toMatch(/^designer\.kind\./)
    for (const word of Object.values(WORDS)) expect(labels, word).toContain(word)
  })
})

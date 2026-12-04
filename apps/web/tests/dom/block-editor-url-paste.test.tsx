/**
 * The URL paste choices (spec 02.05): a bare web address pasted into an empty row waits for a
 * choice (bookmark, link in text, plain text) instead of going in as it came. The last choice made
 * is offered first for the rest of the session. Pastes that are not a bare address are untouched.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const empty = {
  id: 'b1',
  pageId: 'p1',
  parentId: null,
  type: 'paragraph',
  text: [],
  props: {},
  position: 'V',
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
}
const filled = { ...empty, id: 'b2', text: [{ t: 'words' }], position: 'W' }

vi.mock('@/lib/blocks-api', () => ({
  fetchPageBlocks: vi.fn(async () => [empty, filled]),
  sendBlockOps: vi.fn(async () => [empty, filled]),
}))
vi.mock('@/components/collab/useCollabSession', () => ({
  useCollabSession: () => ({ status: 'off', localEdit: () => {} }),
}))
vi.mock('@/lib/use-app-translator', async () => {
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/s6am-surgery-prefs')
  return {
    useAppTranslator: () => ({
      t: (key: string) => (lane.en as Record<string, string>)[key] ?? key,
      dir: 'ltr',
    }),
  }
})

const { BlockEditor } = await import('../../src/components/pages/blocks/BlockEditor')
const { sendBlockOps } = await import('@/lib/blocks-api')

const URL_TEXT = 'https://www.example.org/page'

const paste = (el: Element, text: string) =>
  fireEvent.paste(el, {
    clipboardData: {
      getData: (type: string) => (type === 'text/plain' ? text : ''),
      types: ['text/plain'],
    },
  })

const rows = async (container: HTMLElement) => {
  await waitFor(() => expect(container.querySelectorAll('textarea').length).toBeGreaterThan(1))
  return container.querySelectorAll('textarea')
}

afterEach(() => {
  cleanup()
  vi.mocked(sendBlockOps).mockClear()
})

describe('pasting a bare address', () => {
  it('offers the three choices on an empty row and writes nothing until one is picked', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    const [first] = await rows(container)
    paste(first!, URL_TEXT)
    const group = await screen.findByRole('group', { name: /web address/i })
    expect(group.querySelectorAll('button')).toHaveLength(3)
    expect((first as HTMLTextAreaElement).value).toBe('')
    expect(sendBlockOps).not.toHaveBeenCalled()
  })

  it('turns the row into a one row link list on Bookmark', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    const [first] = await rows(container)
    paste(first!, URL_TEXT)
    fireEvent.click(await screen.findByRole('button', { name: 'Bookmark' }))
    await waitFor(() => expect(sendBlockOps).toHaveBeenCalled())
    const ops = vi.mocked(sendBlockOps).mock.calls[0]![2] as Record<string, unknown>[]
    expect(ops[0]).toMatchObject({
      kind: 'convert',
      id: 'b1',
      type: 'links',
      props: { rows: [{ name: 'example.org', address: URL_TEXT }] },
    })
  })

  it('types a Markdown link on Link in text, and remembers the choice for the next paste', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    const [first] = await rows(container)
    paste(first!, URL_TEXT)
    fireEvent.click(await screen.findByRole('button', { name: 'Link in text' }))
    await waitFor(() =>
      expect((first as HTMLTextAreaElement).value).toBe(`[example.org](${URL_TEXT})`),
    )
    paste(first!, URL_TEXT)
    // The row now holds text, so the second paste is not offered the choices.
    expect(screen.queryByRole('group', { name: /web address/i })).toBeNull()
  })

  it('does not intercept an address pasted into a row that already has words', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    const all = await rows(container)
    paste(all[1]!, URL_TEXT)
    expect(screen.queryByRole('group', { name: /web address/i })).toBeNull()
  })

  it('puts the address in as typed on Escape', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    const [first] = await rows(container)
    paste(first!, URL_TEXT)
    const group = await screen.findByRole('group', { name: /web address/i })
    fireEvent.keyDown(group, { key: 'Escape' })
    await waitFor(() => expect((first as HTMLTextAreaElement).value).toBe(URL_TEXT))
  })
})

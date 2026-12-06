/**
 * Derived data that was rebuilt on every render, and the proof that it no longer is.
 *
 * Each test below mounts the real component with its list supplied by a counting proxy: every read
 * of one element of that list is one unit of work, so the number is the rebuild itself rather than a
 * story about it. The mount happens first, then the counter is zeroed and the component is
 * re-rendered with exactly the same inputs. A correct memo does none of that work; delete the memo
 * and the count comes straight back, which is what these assertions are for.
 *
 * The one number that is not zero after a re-render is the block editor's: its cursor list is read
 * once per render by the hint pass (a different derivation, outside this change), so the assertion
 * there is one pass instead of one pass per row.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// The DOM config transforms JSX with the classic runtime, so a source module that writes JSX
// without importing React resolves `React` from the global. Next compiles it with the automatic one.
;(globalThis as unknown as { React: typeof React }).React = React

/** Element reads on one list, so a full pass over n items counts n. */
function counted<T>(items: T[]): { list: T[]; reads: () => number; reset: () => void } {
  let reads = 0
  const list = new Proxy(items, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) reads += 1
      return Reflect.get(target, prop, receiver)
    },
  })
  return { list, reads: () => reads, reset: () => (reads = 0) }
}

const bell = vi.hoisted(() => ({ notifications: [] as unknown[] }))
const siteBlock = vi.hoisted(() => ({ data: null as unknown }))
const graph = vi.hoisted(() => ({ nodes: [] as unknown[] }))
const collab = vi.hoisted(() => ({ cursors: [] as unknown[] }))
const inbox = vi.hoisted(() => ({ items: [] as unknown[], deferred: [] as unknown[] }))

const snapshotView = {
  workspaceId: 'local',
  setting: { keepSource: false, updatedAt: '', updatedBy: null },
  defaultKeepSource: false,
  explainerKey: 's6l.snapshot.settingExplainer',
  retentionDays: 30,
  items: [],
  totalBytes: 0,
}

vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => {
    if (path.includes('/prefs')) throw new TypeError('Failed to fetch')
    if (path.includes('/api/dashboard')) return { notifications: bell.notifications }
    if (path.includes('/api/decks')) return { decks: [] }
    if (path.includes('/api/snapshots')) return snapshotView
    if (path.includes('state=deferred')) return { items: inbox.deferred }
    return { items: inbox.items, counts: {} }
  },
  apiSend: async () => ({}),
  isTimeoutError: () => false,
  HubApiError: class HubApiError extends Error {},
}))

vi.mock('@/lib/notes-actions', () => ({ resolveWorkspaceId: async () => 'ws-1' }))
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: async (path: string) => {
    if (path !== 'pages/graph') throw new Error(`unexpected ${path}`)
    return { nodes: graph.nodes, edges: [] }
  },
}))
vi.mock('@/components/knowledge/LocalGraph', () => ({ LocalGraph: () => null }))
vi.mock('@/components/knowledge/AlternateRoutesPanel', () => ({
  AlternateRoutesPanel: () => null,
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

vi.mock('@/lib/blocks-api', () => {
  const blocks = Array.from({ length: 8 }, (_, index) => ({
    id: `b${index + 1}`,
    pageId: 'p1',
    parentId: null,
    type: 'paragraph',
    text: [{ t: `row ${index + 1}` }],
    props: {},
    position: 'V',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }))
  return {
    fetchPageBlocks: vi.fn(async () => blocks),
    sendBlockOps: vi.fn(async () => blocks),
  }
})

vi.mock('@/components/collab/useCollabSession', () => ({
  useCollabSession: () => ({ status: 'on', localEdit: () => {} }),
}))

vi.mock('@/components/collab/useRemoteCursors', () => ({
  useRemoteCursors: () => ({ cursors: collab.cursors, self: 'me', report: () => {} }),
}))

const { NotificationBell } = await import('../../src/components/NotificationBell')
const { SiteBlockList } = await import('../../src/components/focus/SiteBlockList')
const { NoteGraphView } = await import('../../src/components/pages/NoteGraphView')
const { BlockEditor } = await import('../../src/components/pages/blocks/BlockEditor')
const InboxPage = (await import('../../app/inbox/page')).default

afterEach(cleanup)

const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })

/**
 * Three re-renders with the same inputs: the window every assertion below measures. Each pass has to
 * build its element again - React bails out of a re-render whose element is the same object, and a
 * test that hands it one measures nothing.
 */
function reRenderThreeTimes(again: () => void): void {
  for (let pass = 0; pass < 3; pass += 1) again()
}

describe('the notification bell', () => {
  it('filters the notification list once, not once per reading of it', async () => {
    const list = counted(
      Array.from({ length: 40 }, (_, index) => ({
        id: `n${index}`,
        tone: index % 5 === 0 ? 'info' : 'warning',
        title: `Notification ${index}`,
        href: '/review',
      })),
    )
    bell.notifications = list.list
    const query = client()
    const tree = () => (
      <QueryClientProvider client={query}>
        <NotificationBell />
      </QueryClientProvider>
    )
    const { rerender } = render(tree())
    await waitFor(() => expect(list.reads()).toBeGreaterThan(0))

    // The panel stays shut, so the list is read by the derivations and by nothing else.
    list.reset()
    reRenderThreeTimes(() => rerender(tree()))
    expect(list.reads()).toBe(0)
  })
})

describe('the site block list', () => {
  it('builds the hit map once per payload, not once per keystroke', async () => {
    const hits = counted(
      Array.from({ length: 30 }, (_, index) => ({
        host: `site${index}.example`,
        pattern: null,
        hits: 3,
      })),
    )
    siteBlock.data = {
      ok: true,
      entries: [
        { id: 1, pattern: 'site1.example', scope: 'host', note: null, createdAt: '2026-01-01' },
      ],
      hits: hits.list,
      conflicts: [],
    }
    // `staleTime: Infinity` keeps the seeded payload in the cache: a refetch would replace it with
    // the transport mock's answer and the test would measure an empty list instead of this one.
    const query = client()
    query.setQueryData(['focus-blocklist'], siteBlock.data)
    const tree = () => (
      <QueryClientProvider client={query}>
        <SiteBlockList />
      </QueryClientProvider>
    )
    const { rerender } = render(tree())
    await waitFor(() => expect(hits.reads()).toBeGreaterThan(0))

    hits.reset()
    reRenderThreeTimes(() => rerender(tree()))
    expect(hits.reads()).toBe(0)
  })
})

describe('the note graph', () => {
  it('ranks the nodes once for both the default focus and the drawn set', async () => {
    const nodes = counted(
      Array.from({ length: 25 }, (_, index) => ({
        id: `page-${index}`,
        title: `Page ${index}`,
        degree: index,
        kind: 'doc',
        createdAt: null,
        updatedAt: null,
      })),
    )
    graph.nodes = nodes.list
    const { rerender } = render(<NoteGraphView />)
    await waitFor(() => expect(document.querySelectorAll('svg circle').length).toBeGreaterThan(0))

    nodes.reset()
    reRenderThreeTimes(() => rerender(<NoteGraphView />))
    expect(nodes.reads()).toBe(0)
  })
})

describe('the block editor', () => {
  it('walks the cursor list once per render, not once per row', async () => {
    const cursors = counted(
      Array.from({ length: 6 }, (_, index) => ({
        userId: `user-${index}`,
        blockId: `b${(index % 8) + 1}`,
        anchor: 0,
        head: 0,
        color: '#0b7285',
        movedAtMs: 0,
        state: 'editing',
      })),
    )
    collab.cursors = cursors.list
    const { container, rerender } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    await waitFor(() => expect(container.querySelector('textarea')).not.toBeNull())

    cursors.reset()
    reRenderThreeTimes(() => rerender(<BlockEditor pageId="p1" workspaceId="w1" />))
    // Eight rows used to filter all six cursors each: 48 reads per render on top of the hint pass's
    // six. One grouped pass is six, so three re-renders cost eighteen instead of a hundred and
    // sixty-two.
    expect(cursors.reads()).toBe(18)
  })
})

describe('the inbox page', () => {
  it('works out the next deferred item and the filtered rows once per input', async () => {
    const items = counted(
      Array.from({ length: 20 }, (_, index) => ({
        id: index + 1,
        text: `item ${index + 1}`,
        sourceUrl: null,
        sourceTitle: null,
        tags: [],
        createdAt: '2026-12-01T00:00:00Z',
        state: 'new',
        deferredUntil: null,
        acceptedRef: null,
        conversion: null,
      })),
    )
    const deferred = counted(
      Array.from({ length: 15 }, (_, index) => ({
        id: 100 + index,
        text: `deferred ${index + 1}`,
        sourceUrl: null,
        sourceTitle: null,
        tags: [],
        createdAt: '2026-12-01T00:00:00Z',
        state: 'deferred',
        deferredUntil: `2026-12-${String(index + 2).padStart(2, '0')}`,
        acceptedRef: null,
        conversion: null,
      })),
    )
    inbox.items = items.list
    inbox.deferred = deferred.list
    const query = client()
    const tree = () => (
      <QueryClientProvider client={query}>
        <InboxPage />
      </QueryClientProvider>
    )
    const { container, rerender } = render(tree())
    await waitFor(() => expect(container.textContent).toContain('item 1'))
    // Both queries have landed; let their last render settle before the counter starts.
    await new Promise((resolve) => setTimeout(resolve, 150))

    items.reset()
    deferred.reset()
    reRenderThreeTimes(() => rerender(tree()))
    // The sort of the deferred list and the filter over the tab's rows ran on every render: twenty
    // row reads and fifteen deferred reads each time.
    expect(items.reads()).toBe(0)
    expect(deferred.reads()).toBe(0)
  })
})

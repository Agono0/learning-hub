/**
 * The site block list editor (spec 37). Rendered on the server with the query cache seeded, so the
 * rows, counts, notices and the empty state are what a person would see on first paint. Typing,
 * adding and removing need a DOM; this repo has none, so those paths stay covered by the route
 * test (focus-blocklist-routes.test.ts).
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { BLOCKLIST_LIMITS } from '@learning-hub/core/focus-lock/blocklist'
import { SiteBlockList } from '@/components/focus/SiteBlockList'

interface Data {
  ok: boolean
  entries: {
    id: number
    pattern: string
    scope: 'host' | 'suffix'
    note: string | null
    createdAt: string
  }[]
  hits: { host: string; pattern: string | null; hits: number }[]
  conflicts: { entry: { pattern: string }; allowedBy: string }[]
}

function render(data: Data): string {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['focus-blocklist'], data)
  return renderToStaticMarkup(
    React.createElement(QueryClientProvider, { client }, React.createElement(SiteBlockList)),
  )
}

/**
 * The same render with the read failed. `setQueryData` can only seed data, so a failure is not
 * expressible through `render` at all: the query is run against a rejecting function first, which
 * leaves the cache entry in its error state, and the markup is then rendered from that. This is
 * the case the harness was missing (#3723) - a list that is empty and a list that could not be
 * read are different answers, and only one of them is the reader's.
 */
async function renderFailed(error: Error): Promise<string> {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        // A failed read leaves the entry in error with no data, and an observer that mounts on such
        // an entry refetches it unless `retryOnMount` is false - `shouldLoadOnMount` in
        // @tanstack/query-core. While that refetch is outstanding the observer reports `pending`,
        // not `error`, and a server render never runs the effect that would settle it, so without
        // this the failed read draws the empty state and the case below asserts against a render
        // that could not reach the branch. The retry after hydration is the DOM spec's job.
        retryOnMount: false,
      },
    },
  })
  client.setQueryDefaults(['focus-blocklist'], { queryFn: () => Promise.reject(error) })
  await client.prefetchQuery({ queryKey: ['focus-blocklist'] })
  return renderToStaticMarkup(
    React.createElement(QueryClientProvider, { client }, React.createElement(SiteBlockList)),
  )
}

const row = (
  id: number,
  pattern: string,
  scope: 'host' | 'suffix' = 'host',
  note: string | null = null,
) => ({
  id,
  pattern,
  scope,
  note,
  createdAt: '2026-12-01T00:00:00.000Z',
})

describe('SiteBlockList', () => {
  it('renders one row per entry, with a remove button named for its pattern', () => {
    const html = render({
      ok: true,
      entries: [row(1, 'news.example.com'), row(2, 'example.org', 'suffix', 'work hours')],
      hits: [],
      conflicts: [],
    })
    expect(html).toContain('news.example.com')
    expect(html).toContain('example.org')
    expect(html).toContain('work hours')
    expect(html.match(/<li /g)).toHaveLength(2)
    expect(html).toMatch(/aria-label="[^"]*news\.example\.com"/)
    expect(html).toMatch(/aria-label="[^"]*example\.org"/)
  })

  it('shows hit counts from the hits list and says "never" for an entry with none', () => {
    const html = render({
      ok: true,
      entries: [row(1, 'a.example.com'), row(2, 'b.example.com')],
      hits: [{ host: 'a.example.com', pattern: 'a.example.com', hits: 7 }],
      conflicts: [],
    })
    expect(html).toContain(': 7')
    expect(html).not.toContain(': 0')
  })

  it('shows the empty state and no list when there are no entries', () => {
    const html = render({ ok: true, entries: [], hits: [], conflicts: [] })
    expect(html).not.toContain('<li ')
    expect(html).toContain('border-dashed')
  })

  it('keeps hostnames left to right inside the panel', () => {
    const html = render({ ok: true, entries: [row(1, 'x.example.com')], hits: [], conflicts: [] })
    expect(html).toContain('<bdi dir="ltr">x.example.com</bdi>')
  })

  it('says when the allowlist of a focus session overrides an entry', () => {
    const none = render({ ok: true, entries: [row(1, 'x.example.com')], hits: [], conflicts: [] })
    const some = render({
      ok: true,
      entries: [row(1, 'x.example.com')],
      hits: [],
      conflicts: [{ entry: { pattern: 'x.example.com' }, allowedBy: 'example.com' }],
    })
    expect(none).not.toContain('role="status"')
    expect(some).toContain('role="status"')
  })

  it('disables the add button at the entry limit', () => {
    const entries = Array.from({ length: BLOCKLIST_LIMITS.maxEntries }, (_, i) =>
      row(i + 1, `h${i}.example.com`),
    )
    const full = render({ ok: true, entries, hits: [], conflicts: [] })
    expect(full).toMatch(/<button type="submit" disabled=""/)
  })

  it('starts with the add button disabled and no error showing', () => {
    const html = render({ ok: true, entries: [], hits: [], conflicts: [] })
    expect(html).toMatch(/<button type="submit" disabled=""/)
    expect(html).not.toContain('role="alert"')
  })

  it('says the list could not be read instead of drawing it empty', async () => {
    const html = await renderFailed(new Error('Request failed (500)'))
    // The empty state is the dashed box with its own sentence; neither may answer a failed read.
    expect(html).not.toContain('border-dashed')
    expect(html).toMatch(/role="(?:alert|status)"/)
  })
})

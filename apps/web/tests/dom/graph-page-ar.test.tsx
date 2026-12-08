/**
 * The knowledge graph page speaks the reader's language, failures included.
 *
 * The page printed its header, both nav buttons, the view switcher and its three items, the node-kind
 * filter row, the empty states, the whole prerequisite section, the remove dialog and the remedial
 * panel in English, and it named the node kinds by appending an `s` to the kind id - an English
 * pluralisation that ships "notes" into an Arabic row.
 *
 * Both failure branches fell through to the English `LoadFailure` with a raw `failure.what.*` slug,
 * so an Arabic page showed an Arabic frame over an English failure. That is the branch this test
 * spends most of its assertions on.
 *
 * Run locally on 2026-12-08 against main's catalogs, with the rest of the Arabic DOM suite; the PR
 * body names the pass count.
 */
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import GraphPage from '../../app/graph/page'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

/** The translator isolates a substituted value in an RTL sentence: U+2068 ... U+2069. */
const isolate = (text: string) => '\u2068' + text + '\u2069'


const transport = vi.hoisted(() => ({
  apiGet: vi.fn(async (url: string) => {
    if (url.includes('/remedial')) return { result: null, prereqs: [] }
    return { nodes: [], edges: [] }
  }),
  apiSend: vi.fn(async () => ({})),
}))

vi.mock('@/lib/transport', () => transport)
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))
vi.mock('next/dynamic', () => ({ default: () => () => <div data-testid="force-graph" /> }))
vi.mock('@/components/SchemaDistillationStudio', () => ({
  SchemaDistillationStudio: () => <div data-testid="schema-studio" />,
}))
vi.mock('@/components/graph/KnowledgeGraphEdges', () => ({
  KnowledgeGraphEdges: () => <div data-testid="graph-edges" />,
}))

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  transport.apiGet.mockClear()
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the header, the view switcher and the node kinds in Arabic', async () => {
  render(<GraphPage />, { wrapper })

  expect(await screen.findByText(s4Ar['s4.graph.title'])).toBeTruthy()
  const text = document.body.textContent ?? ''
  expect(text).toContain(s4Ar['s4.graph.subtitle'])
  expect(screen.getByLabelText(s4Ar['s4.graph.view.label'])).toBeTruthy()
  expect(text).toContain(s4Ar['s4.graph.view.web'])
  for (const key of [
    's4.graph.kind.note',
    's4.graph.kind.idea',
    's4.graph.kind.skill',
    's4.graph.kind.card',
  ] as const) {
    expect(text).toContain(s4Ar[key])
  }
  expect(text).not.toContain(s4En['s4.graph.title'])
  expect(text).not.toContain(s4En['s4.graph.view.web'])
})

it('leaves no raw key or English empty state on the page', async () => {
  render(<GraphPage />, { wrapper })
  await screen.findByText(s4Ar['s4.graph.title'])

  // The empty state lands when the query resolves, not on the first paint: wait for it rather than
  // reading the header's frame.
  expect(await screen.findByText(s4Ar['s4.graph.empty.nodes.title'])).toBeTruthy()
  const text = document.body.textContent ?? ''
  expect(text).not.toContain('s4.graph.')
  expect(text).not.toContain('failure.what')
  expect(text).toContain(s4Ar['s4.graph.empty.nodes.body'])
  expect(text).not.toContain(s4En['s4.graph.empty.nodes.title'])
})

it('says the graph failure in Arabic, naming the graph in Arabic', async () => {
  transport.apiGet.mockImplementation(async () => {
    throw new Error('boom')
  })

  render(<GraphPage />, { wrapper })

  const failures = await screen.findAllByTestId('localized-load-failure')
  const said = failures.map((node) => node.textContent ?? '').join(' ')
  const expected = s4Ar['s4.el.failure.loadTitle'].replace(
    '{what}',
    isolate(s4Ar['s4.graph.what.graph']),
  )
  expect(said).toContain(expected)
  expect(said).not.toContain('failure.what')
  expect(said).not.toContain(s4En['s4.graph.what.graph'])
})

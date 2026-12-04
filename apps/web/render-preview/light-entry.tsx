/**
 * Generic mount for the light-theme sweep: photographs one component or page, picked by `?c=`, with
 * no props and a fetch stub that answers every path with an empty object. A component that needs props
 * or a richer payload throws into the boundary and is reported as "not mounted", never as clean.
 *
 * The keys come from `light-targets.ts`, which `light-targets.mjs` writes from a list of file paths.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { targets } from './light-targets'

document.body.className = 'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const params = new URLSearchParams(window.location.search)
const key = params.get('c') ?? ''

/**
 * A payload that is empty at every depth: `.length` is 0, array methods return nothing, every other
 * property is another empty payload, and it prints as ''. It lets a component that reads
 * `data.items.map(...)` or `data.totals.count` mount without a fixture; it paints the empty state.
 */
const ARRAY_EMPTY = new Set(['map', 'filter', 'flatMap', 'slice', 'concat', 'sort', 'reverse', 'entries', 'keys', 'values'])
function nothing(): unknown {
  const target = function () {}
  const p: unknown = new Proxy(target, {
    get(_t, prop) {
      if (prop === 'length') return 0
      if (prop === 'then' || prop === '$$typeof' || prop === 'constructor') return undefined
      if (prop === Symbol.iterator) return function* () {}
      if (prop === Symbol.toPrimitive) return () => ''
      if (typeof prop === 'symbol') return undefined
      if (ARRAY_EMPTY.has(prop)) return () => []
      if (prop === 'find' || prop === 'at') return () => undefined
      if (prop === 'some') return () => false
      if (prop === 'every') return () => true
      if (prop === 'forEach') return () => undefined
      if (prop === 'reduce') return (_f: unknown, init: unknown) => init
      if (prop === 'includes' || prop === 'has') return () => false
      if (prop === 'toString' || prop === 'toFixed' || prop === 'toLocaleString' || prop === 'join') return () => ''
      return nothing()
    },
    apply: () => nothing(),
    has: () => false,
    ownKeys: () => [],
    getOwnPropertyDescriptor: () => undefined,
  })
  return p
}

const empty = () =>
  Promise.resolve({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => nothing(),
    text: async () => '',
    blob: async () => new Blob([]),
  } as unknown as Response)
window.fetch = empty as typeof window.fetch

class Boundary extends React.Component<{ children: React.ReactNode }, { error: string | null }> {
  state = { error: null as string | null }
  static getDerivedStateFromError(e: unknown) {
    return { error: String(e).slice(0, 200) }
  }
  render() {
    if (this.state.error) {
      document.body.setAttribute('data-mount-error', this.state.error)
      return <div data-mount-error>{this.state.error}</div>
    }
    return this.props.children
  }
}

const load = targets[key]
const host = document.getElementById('root')!
if (!load) {
  document.body.setAttribute('data-mount-error', 'unknown target ' + key)
} else {
  load()
    .then((mod: Record<string, unknown>) => {
      const stem = key.split('/').pop()!.replace(/\.tsx$/, '')
      const pick =
        (mod.default as React.ComponentType) ??
        (mod[stem] as React.ComponentType) ??
        (Object.values(mod).find((v) => typeof v === 'function' && /^[A-Z]/.test((v as { name: string }).name)) as
          | React.ComponentType
          | undefined)
      if (!pick) throw new Error('no component export')
      const C = pick as React.ComponentType<Record<string, unknown>>
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      createRoot(host).render(
        <Boundary>
          <QueryClientProvider client={client}>
            <div className="mx-auto max-w-3xl p-4">
              <C />
            </div>
          </QueryClientProvider>
        </Boundary>,
      )
      document.body.setAttribute('data-mounted', '1')
    })
    .catch((e) => document.body.setAttribute('data-mount-error', String(e).slice(0, 200)))
}

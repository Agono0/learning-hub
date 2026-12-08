/**
 * Browser harness for the command palette over /access: the real AccessOverviewView on the real
 * GlassField with the real CommandPalette opened on top of it.
 *
 * Why this fixture exists: the material's bend is only visible where a card overlaps content with an
 * edge, and the palette is the one surface in the app that is always over content. Every other page
 * puts its cards in flow over a blurred mesh, which has no edge to refract, so a card there reads as
 * tint and rim and nothing else. This is the frame where the displacement has something to work on.
 *
 * It photographs the screen, not a mock of it: the same component the route mounts, the same
 * GlassPanel surface, the same palette tokens. What it cannot prove is listed in the report that
 * ships with the frames - nothing is fetched, and this is a `file://` document rather than the app
 * served by Next.
 *
 * `?variant=fallback` is not a variant of this entry: the frosted fallback is chosen inside
 * LiquidGlass from the browser's own capabilities, so the fallback still is the same page shot in a
 * browser that reports no `backdrop-filter: url()` support (a Safari user agent). See
 * shoot-liquid-glass.mjs.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { AccessOverviewView, type OverviewPayload } from '@/components/AccessOverviewView'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GlassField } from '@/components/ambient/glass-field'
import { CommandPalette } from '@/components/CommandPalette'
import { OPEN_PALETTE_EVENT } from '@/lib/on-demand-dialogs'

// `?lang=ar` renders the same screen in Arabic, right to left, which is how the phone build shows it
// to an Arabic reader. Nothing else changes: same payload, same components, same surface.
const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

const payload: OverviewPayload = {
  ok: true,
  rows: [
    {
      workspaceId: 'ws-research',
      name: 'Research methods',
      kind: 'workspace',
      state: 'active',
      membership: 'active',
      role: 'owner',
      guest: false,
      suspended: false,
      archived: false,
      reachableCount: 148,
    },
    {
      workspaceId: 'ws-clinical',
      name: 'Clinical psychology',
      kind: 'workspace',
      state: 'active',
      membership: 'active',
      role: 'editor',
      guest: false,
      suspended: false,
      archived: false,
      reachableCount: 62,
    },
    {
      workspaceId: 'ws-thesis',
      name: 'Thesis — attention and memory',
      kind: 'workspace',
      state: 'active',
      membership: 'guest',
      role: 'commenter',
      guest: true,
      suspended: false,
      archived: false,
      reachableCount: 9,
    },
    {
      workspaceId: 'ws-archive',
      name: 'Undergraduate notes',
      kind: 'workspace',
      state: 'archived',
      membership: 'active',
      role: 'viewer',
      guest: false,
      suspended: false,
      archived: true,
      reachableCount: 311,
    },
  ],
  limitKeys: ['access.overview.limit.noRefresh', 'access.overview.limit.ownGrants'],
  detail: {
    workspaceId: 'ws-research',
    powers: {
      held: ['content.read', 'content.comment', 'content.edit', 'sharing.invite'],
      missing: ['members.role', 'settings.workspace'],
      ownerExclusive: ['content.delete'],
      readOnly: false,
    },
    list: {
      groups: [
        {
          folderId: 'f-methods',
          folderTitle: 'Methods',
          items: [
            {
              pageId: 'p-1',
              title: 'Sampling and recruitment',
              folderId: 'f-methods',
              role: 'owner',
              manageable: true,
              linkOnly: false,
            },
            {
              pageId: 'p-2',
              title: 'Interview protocol v3',
              folderId: 'f-methods',
              role: 'owner',
              manageable: true,
              linkOnly: false,
            },
            {
              pageId: 'p-3',
              title: 'Coding frame',
              folderId: 'f-methods',
              role: 'editor',
              manageable: false,
              linkOnly: false,
            },
          ],
        },
        {
          folderId: null,
          folderTitle: null,
          items: [
            {
              pageId: 'p-4',
              title: 'Reading list — memory consolidation',
              folderId: null,
              role: 'owner',
              manageable: true,
              linkOnly: false,
            },
            {
              pageId: 'p-5',
              title: 'Supervision notes',
              folderId: null,
              role: 'editor',
              manageable: false,
              linkOnly: true,
            },
          ],
        },
      ],
      matched: 148,
      truncated: true,
      cap: 200,
      manageOnly: false,
    },
  },
}

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function App() {
  React.useEffect(() => {
    // The palette opens from its own event, the same one the app's hotkey dispatches.
    const id = setTimeout(() => window.dispatchEvent(new CustomEvent(OPEN_PALETTE_EVENT)), 700)
    return () => clearTimeout(id)
  }, [])
  return (
    <QueryClientProvider client={qc}>
      <GlassField />
      <AccessOverviewView
        locale={lang}
        data={payload}
        failed={false}
        forMember={null}
        selected="ws-research"
        manageOnly={false}
          onSelect={() => {}}
          onToggleManage={() => {}}
      />
      <CommandPalette />
    </QueryClientProvider>
  )
}

createRoot(document.getElementById('root') as HTMLElement).render(<App />)

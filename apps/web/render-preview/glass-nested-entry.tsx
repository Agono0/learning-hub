/**
 * Browser harness for stacked overlays: what one filtered pane does when another sits on top of it.
 *
 * `?shape=a` a real Dialog (its surface is `.panel-elevated`: blur and saturate, no displacement
 *   map) open over the converted glass palette.
 * `?shape=b` a glass dialog over the glass palette - two displacement filters stacked. The dialog
 *   surface here is SIMULATED: it is a GlassPanel with the dialog's own padding and max width, not
 *   `DialogContent`, because converting that component is what this frame is meant to decide. Read
 *   it as "what the conversion would look like", not as the converted component.
 * `?shape=c` a real DropdownMenu open inside a real Dialog - a small elevated menu over an
 *   elevated dialog.
 *
 * The page underneath is the same real AccessOverviewView on the real GlassField the palette
 * fixture uses, so the stack is over content with an edge rather than over a flat colour.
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
import { GlassPanel } from '@/components/ui/glass-panel'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { OPEN_PALETTE_EVENT } from '@/lib/on-demand-dialogs'

// `?lang=ar` renders the same screen in Arabic, right to left, which is how the phone build shows it
// to an Arabic reader. Nothing else changes: same payload, same components, same surface.
const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const shape = params.get('shape') ?? 'a'
const noPalette = params.get('nopalette') === '1'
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

function DialogBody() {
  return (
    <>
      <p className="text-sm">
        Delete <strong>Research methods</strong>? 148 items lose access and the workspace cannot be
        restored.
      </p>
      <div className="flex justify-end gap-2">
        <button type="button" className="rounded border px-3 py-1.5 text-sm">
          Cancel
        </button>
        <button type="button" className="rounded border px-3 py-1.5 text-sm">
          Delete workspace
        </button>
      </div>
    </>
  )
}

function App() {
  React.useEffect(() => {
    // The palette opens from its own event, the same one the app's hotkey dispatches.
    if (noPalette) return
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
      {shape === 'a' ? (
        <Dialog open>
          <DialogContent title="Delete workspace" description="This cannot be undone">
            <DialogBody />
          </DialogContent>
        </Dialog>
      ) : null}
      {shape === 'b' ? (
        <div className="fixed inset-0 z-[80]" data-nested="glass-dialog">
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
          <div className="absolute inset-0 grid place-items-center p-4 sm:p-6">
            <GlassPanel
              as="div"
              radius={16}
              tint={0.22}
              frost={6}
              className="flex w-full max-w-lg flex-col gap-4 p-6"
            >
              <h2 className="text-base font-semibold">Delete workspace</h2>
              <DialogBody />
            </GlassPanel>
          </div>
        </div>
      ) : null}
      {shape === 'c' ? (
        <Dialog open>
          <DialogContent title="Workspace settings" description="Members and roles">
            <h2 className="text-base font-semibold">Workspace settings</h2>
            <p className="text-sm opacity-70">Research methods - 148 members</p>
            <DropdownMenu open>
              <DropdownMenuTrigger asChild>
                <button type="button" className="rounded border px-3 py-1.5 text-sm">
                  Change role
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>Role</DropdownMenuLabel>
                <DropdownMenuItem>Owner</DropdownMenuItem>
                <DropdownMenuItem>Editor</DropdownMenuItem>
                <DropdownMenuItem>Commenter</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Remove from workspace</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </DialogContent>
        </Dialog>
      ) : null}
    </QueryClientProvider>
  )
}

createRoot(document.getElementById('root') as HTMLElement).render(<App />)

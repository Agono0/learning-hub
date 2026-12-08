// @vitest-environment happy-dom
/**
 * A destination or a member a seat cannot read is not offered (#nav-capability).
 *
 * The negative case is the point: a viewer whose powers do not include the capability the route
 * asks does not see the entry, and the console does not list members its own route would refuse.
 * The powers come from the same overview the routes answer from (`powersFor` off the one role
 * table), and the destination table lives in core (`NAV_DESTINATION_CAPABILITIES`).
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))

import { ALL_NAV_ITEMS, navForViewer } from '../../src/components/nav'
import {
  BUILTIN_ROLE_CAPABILITIES,
  BUILTIN_ROLES,
  CAPABILITIES,
  CONSOLE_PANEL_CAPABILITIES,
  consolePanelVisible,
  capabilityForDestination,
} from '@learning-hub/core/workspace/capabilities'
import { ADMIN_TABS } from '../../src/lib/workspace-admin-controller'
import { WorkspaceAdminConsole } from '../../src/components/workspace-admin/WorkspaceAdminConsole'
import { HubApiError } from '../../src/lib/transport'

const hrefs = (held: string[] | null) =>
  navForViewer(true, held).flatMap((group) => group.items.map((item) => item.href))

/**
 * The nav entries the table gates, and the capabilities they ask for (#6794).
 *
 * Read off the nav's own entries rather than off the table's keys: the table carries area prefixes
 * (`/admin`, `/billing`) beside whole hrefs, and a prefix is not an entry a viewer is offered.
 */
const gatedHrefs = () =>
  ALL_NAV_ITEMS.map((item) => item.href).filter(
    (href) => capabilityForDestination(href) !== null,
  )
const gatedCapabilities = () =>
  [...new Set(gatedHrefs().map((href) => capabilityForDestination(href) as string))]

describe('the nav offers only what the seat can open', () => {
  it('leaves out every gated destination when the seat lacks its capability', () => {
    const seen = hrefs(['content.read'])
    expect(gatedHrefs().length).toBeGreaterThan(0)
    for (const href of gatedHrefs()) expect(seen).not.toContain(href)
  })

  it('offers them back to a seat that holds the capabilities, and keeps ungated entries', () => {
    const seen = hrefs(gatedCapabilities())
    for (const href of gatedHrefs()) expect(seen).toContain(href)
    expect(seen).toContain('/settings')
  })

  it('treats unknown powers as no', () => {
    const seen = hrefs(null)
    for (const href of gatedHrefs()) expect(seen).not.toContain(href)
  })
})

describe('the console does not list members the seat cannot read', () => {
  afterEach(() => {
    cleanup()
    stub.get.mockReset()
  })

  const wire = (held: string[]) => {
    stub.get.mockImplementation((url: string) => {
      if (url.includes('/api/admin/workspaces'))
        return Promise.resolve({ workspaces: [{ id: 'ws-1', name: 'Workspace' }] })
      if (url.includes('/api/access/overview'))
        return Promise.resolve({ detail: { powers: { held } } })
      if (url.includes('/api/admin/members'))
        return Promise.resolve({ members: [{ id: 'm-1', name: 'A Member' }], selfMemberId: null })
      return Promise.resolve({})
    })
  }

  it('asks for no member list when members.read is not held', async () => {
    wire(['content.read'])
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <WorkspaceAdminConsole />
      </QueryClientProvider>,
    )
    await waitFor(() => expect(stub.get.mock.calls.length).toBeGreaterThan(1))
    const memberReads = stub.get.mock.calls.filter((c) =>
      String(c[0]).includes('/api/admin/members'),
    )
    expect(memberReads).toHaveLength(0)
    expect(screen.queryByText('A Member')).toBeNull()
  })
})

describe('the console offers only the panels the seat can work (#4439)', () => {
  afterEach(() => {
    cleanup()
    stub.get.mockReset()
  })

  /** The read a panel issues as soon as it mounts, where it issues one of its own. */
  const PANEL_READS: Record<string, string | null> = {
    members: '/api/admin/members',
    // The ownership panel reads the member list the console has already loaded, so it issues none.
    ownership: null,
    domain: '/api/workspaces/domains',
    plan: '/api/plans/current',
    policy: '/api/admin/settings',
    announcements: '/api/admin/settings',
    handover: '/api/admin/settings',
    danger: '/api/admin/workspace/delete',
  }

  const everyCapability = CAPABILITIES.map((entry) => entry.id)

  const mount = (held: string[]) => {
    stub.get.mockImplementation((url: string) => {
      if (url.includes('/api/admin/workspaces'))
        return Promise.resolve({ workspaces: [{ id: 'ws-1', name: 'Workspace' }] })
      if (url.includes('/api/access/overview'))
        return Promise.resolve({ detail: { powers: { held } } })
      if (url.includes('/api/admin/members'))
        return Promise.resolve({ members: [], selfMemberId: null })
      return Promise.resolve({})
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <WorkspaceAdminConsole />
      </QueryClientProvider>,
    )
  }

  const labelOf = (key: string) => ADMIN_TABS.find((entry) => entry.key === key)?.labelKey ?? key

  it('names a real capability for every panel the console can draw', () => {
    expect(Object.keys(CONSOLE_PANEL_CAPABILITIES).sort()).toEqual(
      ADMIN_TABS.map((entry) => entry.key).sort(),
    )
    const known = new Set<string>(everyCapability)
    for (const [panel, needed] of Object.entries(CONSOLE_PANEL_CAPABILITIES)) {
      expect(needed.length, `${panel} names no capability`).toBeGreaterThan(0)
      for (const id of needed) {
        expect(known.has(id), `${panel}: ${id} is not a catalog capability`).toBe(true)
      }
    }
  })

  for (const [panel, needed] of Object.entries(CONSOLE_PANEL_CAPABILITIES)) {
    it(`draws no ${panel} panel, and issues no read for it, without ${needed.join(' + ')}`, async () => {
      const missing = new Set<string>(needed)
      const held = everyCapability.filter((id) => !missing.has(id))
      // A panel that needs none of the missing capabilities proves the tab row drew at all, so an
      // absent tab is a decision and not a screen that never painted.
      const witness = ADMIN_TABS.find((entry) =>
        (CONSOLE_PANEL_CAPABILITIES[entry.key] ?? []).every((id) => !missing.has(id)),
      )
      mount(held)
      await waitFor(() => expect(stub.get.mock.calls.length).toBeGreaterThan(1))
      if (witness) {
        await waitFor(() => expect(screen.queryByText(labelOf(witness.key))).not.toBeNull())
      }
      expect(screen.queryByText(labelOf(panel))).toBeNull()
      const read = PANEL_READS[panel]
      if (read) {
        expect(stub.get.mock.calls.filter((call) => String(call[0]).includes(read))).toHaveLength(0)
      }
    })
  }

  it('offers every panel back to a seat that holds all of them', async () => {
    mount(everyCapability)
    for (const entry of ADMIN_TABS) {
      await waitFor(() => expect(screen.queryByText(entry.labelKey)).not.toBeNull())
    }
  })
})

describe('the console says what it cannot show (#nav-capability)', () => {
  afterEach(() => {
    cleanup()
    stub.get.mockReset()
  })

  const mount = (held: string[], refused: { workspaces?: boolean; members?: boolean } = {}) => {
    stub.get.mockImplementation((url: string) => {
      if (url.includes('/api/admin/workspaces'))
        return refused.workspaces
          ? Promise.reject(new HubApiError(403, 'Forbidden'))
          : Promise.resolve({ workspaces: [{ id: 'ws-1', name: 'Workspace' }] })
      if (url.includes('/api/access/overview'))
        return Promise.resolve({ detail: { powers: { held } } })
      if (url.includes('/api/admin/members'))
        return refused.members
          ? Promise.reject(new HubApiError(403, 'Forbidden'))
          : Promise.resolve({ members: [{ id: 'm-1', name: 'A Member' }], selfMemberId: null })
      return Promise.resolve({})
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <WorkspaceAdminConsole />
      </QueryClientProvider>,
    )
  }

  const editor = [...BUILTIN_ROLE_CAPABILITIES.editor]

  it('offers the console to exactly the built-in seats that can open one of its panels', () => {
    for (const role of BUILTIN_ROLES) {
      const held = [...BUILTIN_ROLE_CAPABILITIES[role]]
      const opensAPanel = ADMIN_TABS.some((entry) => consolePanelVisible(held, entry.key))
      expect(
        hrefs(held).includes('/workspace-admin'),
        `${role} opens a panel: ${opensAPanel}`,
      ).toBe(opensAPanel)
    }
  })

  it('does not offer a seat the console entry the page would refuse at its first read', () => {
    expect(hrefs(editor)).not.toContain('/workspace-admin')
    expect(hrefs(editor)).not.toContain('/workspace-members')
    expect(hrefs([...BUILTIN_ROLE_CAPABILITIES.admin])).toContain('/workspace-admin')
  })

  it('says the console cannot be shown when its own workspace read is refused', async () => {
    mount(editor, { workspaces: true })
    await waitFor(() => expect(screen.queryByTestId('workspace-admin-not-offered')).not.toBeNull())
    expect(screen.getByText('l7.admin.common.notOffered')).toBeTruthy()
    expect(screen.queryByText('l7.admin.common.error')).toBeNull()
    expect(screen.queryByText('l7.admin.common.retry')).toBeNull()
    expect(screen.queryByTestId('admin-rename-open')).toBeNull()
  })

  it('says the console cannot be shown when the seat can open none of its panels', async () => {
    mount(['audit.read'])
    await waitFor(() => expect(screen.queryByTestId('workspace-admin-not-offered')).not.toBeNull())
    expect(screen.getByText('l7.admin.common.notOffered')).toBeTruthy()
    expect(screen.queryByText('l7.admin.page.tabs')).toBeNull()
    expect(screen.queryByTestId('admin-rename-open')).toBeNull()
  })

  it('says the member list cannot be read when the seat is refused it, with no retry', async () => {
    mount(['audit.read', 'members.read'], { members: true })
    await waitFor(() =>
      expect(screen.queryByTestId('workspace-admin-members-failed')).not.toBeNull(),
    )
    expect(screen.getByText('l7.admin.common.membersRefused')).toBeTruthy()
    expect(screen.queryByText('l7.admin.common.error')).toBeNull()
    expect(screen.queryByText('l7.admin.common.retry')).toBeNull()
  })

  it('offers the rename control only to a seat that holds settings.workspace', async () => {
    mount(['audit.read', 'members.read'])
    await waitFor(() =>
      expect(
        stub.get.mock.calls.some((call) => String(call[0]).includes('/api/access/overview')),
      ).toBe(true),
    )
    expect(screen.queryByTestId('admin-rename-open')).toBeNull()

    cleanup()
    stub.get.mockReset()
    mount(['audit.read', 'members.read', 'settings.workspace'])
    expect(await screen.findByTestId('admin-rename-open')).not.toBeNull()
  })

  it('keeps every declared nav item capability equal to the table the console gates on', () => {
    // One direction only, since #6794: the table also gates whole areas by prefix, and an entry
    // under a prefix (`/settings/vault-erasure`) is gated without declaring a capability of its own.
    // The nav asks the table for every entry now, so a declared capability that disagrees with the
    // table is the mistake this case can still catch.
    for (const item of ALL_NAV_ITEMS) {
      if (item.capability === undefined) continue
      expect(capabilityForDestination(item.href), item.href).toBe(item.capability)
    }
  })

  it('makes every nav item state its access: a capability, owner-only, or the public list', () => {
    const publicDestinations = new Set<string>(
      JSON.parse(
        readFileSync(resolve(process.cwd(), 'tests/fixtures/nav-public-destinations.json'), 'utf8'),
      ) as string[],
    )
    for (const item of ALL_NAV_ITEMS) {
      const declared = item.capability !== undefined || item.ownerOnly === true
      const listed = publicDestinations.has(item.href)
      expect(declared || listed, `${item.href} is neither gated nor in the public list`).toBe(true)
      expect(declared && listed, `${item.href} is gated and also listed as public`).toBe(false)
    }
    for (const href of publicDestinations) {
      expect(
        ALL_NAV_ITEMS.some((item) => item.href === href),
        href,
      ).toBe(true)
    }
  })

  it('marks every destination whose own routes refuse a member seat as owner-only (#6794)', () => {
    // The sweep drove all 359 endpoints these destinations call with a real editor session; each of
    // these pages answered that seat `403 not_owner`. The entry is gated here, not the route.
    // `/course-authoring/changelog` and `/course-authoring/report` are not in this list: #7600 put
    // both pages on the member door, so the nav offers them and the public list carries them.
    const gated = new Set(
      ALL_NAV_ITEMS.filter((item) => item.ownerOnly === true).map((i) => i.href),
    )
    for (const href of [
      '/settings/vault-erasure',
      '/share/plan',
      '/access/grants',
      '/automations',
      '/notes/paths',
      '/sessions',
      '/settings/security',
      '/file-quarantine',
      // Five settings screens whose own routes admit no member session (a read of `requirePrincipal`
      // in `handlers/workspaces`, `sync`, `telemetry/policy`, `vault/log-policy`,
      // `vault/metadata-policy`). They are gated on ownership rather than on a capability row
      // because the refusal is `not_owner` for every non-owner seat, admin included. The hand-marks
      // studio is deliberately not here: it is client-only, it calls no route, and a gate on it
      // would create the refusal rather than mirror one.
      '/settings/developer',
      '/settings/compliance',
      '/settings/log-redaction',
      '/settings/vault-metadata',
      '/settings/telemetry',
    ]) {
      expect(gated.has(href), href).toBe(true)
    }
  })

  it('withholds every owner-only destination from a viewer whose workspace lookup failed', () => {
    const ownerOnly = ALL_NAV_ITEMS.filter((item) => item.ownerOnly === true).map((i) => i.href)
    expect(ownerOnly.length).toBeGreaterThan(0)
    const unreachable = navForViewer(false, null).flatMap((group) => group.items.map((i) => i.href))
    const reachable = navForViewer(true, null).flatMap((group) => group.items.map((i) => i.href))
    for (const href of ownerOnly) {
      expect(unreachable, href).not.toContain(href)
      expect(reachable, href).toContain(href)
    }
  })

  it('withholds the operator console from a viewer whose workspace lookup failed', () => {
    const unreachable = navForViewer(false, null).flatMap((group) => group.items.map((i) => i.href))
    const reachable = navForViewer(true, null).flatMap((group) => group.items.map((i) => i.href))
    expect(unreachable).not.toContain('/settings/operator')
    expect(reachable).toContain('/settings/operator')
  })
})

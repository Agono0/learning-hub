/**
 * `/settings/admin` is offered only to a viewer the console can serve. The console resolves its
 * workspace through `GET /api/workspaces`, which is owner-only, so for anyone else every panel on
 * the page refuses. The nav asks that same question (`useVisibleNav`) instead of guessing a role:
 * these are the two answers it can get, and what the list looks like under each.
 */
import { describe, expect, it } from 'vitest'
import { NAV, navForViewer } from '../src/components/nav'
import { NAV_DESTINATION_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

/** Every gated capability, so these cases are about the console entry, not the seat gates. */
const ALL_POWERS = Object.values(NAV_DESTINATION_CAPABILITIES)

const hrefs = (sections: ReturnType<typeof navForViewer>) =>
  sections.flatMap((section) => section.items.map((item) => item.href))

describe('nav entries that need the console to be reachable', () => {
  it('leaves /settings/admin out when the console resolved no workspace', () => {
    const visible = hrefs(navForViewer(false, ALL_POWERS))
    expect(visible).not.toContain('/settings/admin')
  })

  it('keeps /settings/admin when the console resolved a workspace', () => {
    expect(hrefs(navForViewer(true, ALL_POWERS))).toContain('/settings/admin')
  })

  it('takes exactly one entry away, and it is the owner-only one', () => {
    const all = hrefs(NAV)
    const withoutConsole = hrefs(navForViewer(false, ALL_POWERS))
    expect(all.length - withoutConsole.length).toBe(1)
    expect(all.filter((href) => !withoutConsole.includes(href))).toEqual(['/settings/admin'])
    expect(
      NAV.flatMap((g) => g.items)
        .filter((i) => i.ownerOnly)
        .map((i) => i.href),
    ).toEqual(['/settings/admin'])
  })

  it('keeps every group, and its order, for a viewer who sees the console', () => {
    const sections = navForViewer(true, ALL_POWERS)
    expect(sections.map((s) => s.group)).toEqual(NAV.map((s) => s.group))
    expect(sections.map((s) => s.items.length)).toEqual(NAV.map((s) => s.items.length))
  })

  it('never renders a group it has emptied', () => {
    for (const section of navForViewer(false)) expect(section.items.length).toBeGreaterThan(0)
  })
})

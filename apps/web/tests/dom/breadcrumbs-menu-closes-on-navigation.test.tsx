/**
 * The path menu closes when the page changes (#3963).
 *
 * `Breadcrumbs` has `useEffect(() => setOpen(false), [pageId])`. The body reads nothing at all, so
 * Biome reports `pageId` as "more dependencies than necessary" - it is the navigation signal, not a
 * value the effect reads. scripts/hooks-allowlist.json now records that reading.
 *
 * This test pins it: open the overflow menu, then rerender with a different page. If `pageId` were
 * dropped from the dependency list the effect would not re-run and the menu would stay open over the
 * page the person just navigated to.
 *
 * Render test against the real component; nothing else is stubbed but the translator and the stored
 * locale. Nothing was run when this file was written.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Page } from '@learning-hub/core/pages/index'
import { Breadcrumbs } from '../../src/components/pages/Breadcrumbs'

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))

afterEach(cleanup)

const WORKSPACE = 'w1'

function page(id: string, parentId: string | null, title: string): Page {
  return {
    id,
    workspaceId: WORKSPACE,
    parentId,
    kind: 'doc',
    title,
    icon: null,
    cover: null,
    properties: {},
    position: id,
    locked: false,
    width: null,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
    deletedRootId: null,
  }
}

// Root to p5 is six levels. Above four the middle ancestors fold into the overflow control, which
// is what gives the menu a toggle to open.
const pages: Page[] = [
  page('root', null, 'Root'),
  page('p2', 'root', 'Two'),
  page('p3', 'p2', 'Three'),
  page('p4', 'p3', 'Four'),
  page('p5', 'p4', 'Five'),
]

describe('Breadcrumbs', () => {
  it('closes the overflow menu when the page changes', () => {
    const { rerender } = render(
      <Breadcrumbs pages={pages} pageId="p5" workspaceId={WORKSPACE} onOpen={() => {}} />,
    )
    const toggle = screen.getByRole('button', { name: 'pagesWs.crumbs.overflow' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    rerender(<Breadcrumbs pages={pages} pageId="p4" workspaceId={WORKSPACE} onOpen={() => {}} />)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
})

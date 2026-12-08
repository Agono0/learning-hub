/**
 * The share dialog speaks the reader's language, including the three label maps.
 *
 * This is the file where the English lived in data structures rather than in the JSX: the role map,
 * the level map and the link-state map each held sentences. A map value that is a key and a map value
 * that is a sentence render identically on an English screen, so the screen cannot be the test. This
 * one asserts that no value from any of the three maps reaches the page unresolved: no dotted key in
 * the text, and the Arabic label in each option.
 *
 * Run locally on 2026-12-08 against main's catalogs, with the rest of the Arabic DOM suite; the PR
 * body names the pass count.
 */
import type { ComponentProps } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { ShareDialogView, type ShareState } from '../../src/components/pages/ShareDialog'
import { ar as m1Ar } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages.ar'
import { en as m1En } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'
import { ar as graphAr } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph.ar'
import { ar as lpagesAr } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab.ar'
import { en as lpagesEn } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab'

vi.mock('@/lib/use-modal-overlay', () => ({ useModalOverlay: () => undefined }))

const state: ShareState = {
  broken: false,
  inheritPermissions: false,
  link: { state: 'workspace', level: 'view', address: 'abc123' },
  linkStates: [
    { state: 'off', enabled: true, reasonKey: null },
    { state: 'workspace', enabled: true, reasonKey: null },
    { state: 'anyone', enabled: true, reasonKey: null },
  ],
  // One of the people is the page's owner: the owner label prints only on that row, so a fixture
  // with no owner would never exercise it.
  people: [{ id: 'p1', displayName: 'Sam', level: 'edit', isOwner: true } as never],
}

const noop = () => undefined

function renderView(overrides: Partial<ComponentProps<typeof ShareDialogView>> = {}) {
  return render(
    <ShareDialogView
      open
      state={state}
      loading={false}
      error={null}
      refusal={null}
      needsRestoreConfirm={false}
      busy={false}
      onClose={noop}
      onLevelChange={noop}
      onRemove={noop}
      onAdd={noop}
      onSetLink={noop}
      onRevoke={noop}
      onBreak={noop}
      onRestore={noop}
      {...overrides}
    />,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('leaves no map value unresolved on the page', () => {
  renderView()

  const text = document.body.textContent ?? ''
  // A value left as a key is the defect: it looks fine in English and ships a dotted name in Arabic.
  for (const prefix of ['share.level.', 'm1.share.dialog.', 'pageCanvas.linkState.']) {
    expect(text).not.toContain(prefix)
  }
  expect(text).toContain(graphAr['share.level.edit'])
  expect(text).toContain(m1Ar['m1.share.dialog.link.workspace'])
  expect(text).toContain(m1Ar['m1.share.dialog.people.owner'])
})

it('says the dialog, its fields and its actions in Arabic', () => {
  renderView()

  expect(screen.getByLabelText(lpagesAr['l2.share.dialog.aria'])).toBeTruthy()
  expect(screen.queryByLabelText(lpagesEn['l2.share.dialog.aria'])).toBeNull()
  const text = document.body.textContent ?? ''
  for (const key of [
    'm1.share.dialog.close',
    'm1.share.dialog.add.submit',
    'm1.share.dialog.people.remove',
    'm1.share.dialog.link.revoke',
    'm1.share.dialog.break.action',
  ] as const) {
    expect(text).toContain(m1Ar[key])
    expect(text).not.toContain(m1En[key])
  }
})

it('names the ceiling role in Arabic when a change is refused by the page above', () => {
  renderView({ refusal: { code: 'above_parent', parentRole: 'editor', parentPageId: 'page-2' } })

  const text = document.body.textContent ?? ''
  expect(text).toContain(m1Ar['m1.share.dialog.refusal.above'])
  expect(text).toContain(m1Ar['m1.share.dialog.refusal.gives'])
  // The role comes from the map, so a sentence here means the map value never resolved.
  expect(text).toContain(graphAr['share.level.edit'])
})

it('says the page above gives nothing when it names no role', () => {
  renderView({ refusal: { code: 'above_parent', parentRole: null, parentPageId: null } })

  expect(document.body.textContent ?? '').toContain(m1Ar['m1.share.dialog.refusal.givesNothing'])
})

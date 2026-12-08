/**
 * The advanced share panel speaks the reader's language, and so does its failure.
 *
 * The panel carried both Panel titles, three input names as aria-label and placeholder, three
 * TextArea labels, four buttons, and five notices assembled in JS, all in English. Its failure line
 * came from `writeFailureText`, which builds English from the error taxonomy, so an Arabic page got
 * an Arabic frame over an English failure.
 *
 * The failure here is the one a person actually hits: a manifest that is not JSON. The test submits
 * an empty textarea and asserts the sentence that comes back, in Arabic, naming the thing in Arabic.
 *
 * Not run tonight: local runs are stopped by the owner's order. Written to be run later; the PR body
 * says it was not run.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { AdvancedPanel } from '../../src/components/share/AdvancedPanel'
import { ar as shareAr } from '@learning-hub/core/i18n/catalogs/lanes/l12-share-advanced.ar'
import { en as shareEn } from '@learning-hub/core/i18n/catalogs/lanes/l12-share-advanced'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { ar as lbsharAr } from '@learning-hub/core/i18n/catalogs/lanes/l11b-share-reach.ar'
import { en as lbsharEn } from '@learning-hub/core/i18n/catalogs/lanes/l11b-share-reach'

vi.mock('../../src/components/share/api', () => ({
  shareAction: vi.fn(async () => ({ ok: true, manifest: { channelId: 'ch-1' } })),
}))

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('names both panels, the fields and the buttons in Arabic', () => {
  render(<AdvancedPanel />)

  expect(screen.getByText(shareAr['share.advanced.panel.create'])).toBeTruthy()
  expect(screen.getByText(shareAr['share.advanced.panel.apply'])).toBeTruthy()

  for (const key of [
    'l11b.share.channelId.aria',
    'l11b.share.title.aria',
    'l11b.share.handle.aria',
  ] as const) {
    expect(screen.getByLabelText(shareAr[key])).toBeTruthy()
    expect(screen.queryByLabelText(shareEn[key])).toBeNull()
  }

  const text = document.body.textContent ?? ''
  expect(text).toContain(shareAr['share.advanced.create'])
  expect(text).toContain(shareAr['share.advanced.merge'])
  expect(text).not.toContain(shareEn['share.advanced.panel.create'])
  expect(text).not.toContain(shareEn['share.advanced.merge'])
})

it('says a failed manifest in Arabic, naming the change in Arabic', () => {
  render(<AdvancedPanel />)

  // An empty textarea is not JSON, which is the failure a person hits by pressing the button early.
  fireEvent.click(screen.getByText(shareAr['share.advanced.host']))

  const expected = s4Ar['s4.el.failure.writeTitle'].replace(
    '{what}',
    shareAr['share.advanced.what'],
  )
  expect(screen.getByText(new RegExp(expected.replace('.', '\\.')))).toBeTruthy()
  const text = document.body.textContent ?? ''
  expect(text).not.toContain(shareEn['share.advanced.what'])
  expect(text).not.toContain('s4.el.failure')
})

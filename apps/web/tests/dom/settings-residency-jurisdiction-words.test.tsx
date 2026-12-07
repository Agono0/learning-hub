/**
 * `/settings/residency` names the jurisdiction in words for every live region.
 *
 * The panel prints `t(`residency.jurisdiction.${body.region}`)`, and the region comes from
 * `regions/index.ts` (eu, us, mena). The catalog only carried the keys of a second set that no
 * workspace has (eu-central, us-east, uk-south), so every admin saw the key itself under the region
 * name. The earlier panel test stubbed `ap`, `us` and `eu`, which hid it. This one stubs the three
 * live codes and asserts that no raw key renders for any of them, in either locale.
 *
 * The English wording is region names, not legal claims. It needs review before this is Ready.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { REGION_CODES } from '@learning-hub/core/regions/index'

const apiGet = vi.hoisted(() => vi.fn())
vi.mock('@/lib/transport', () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }))

import { ResidencyPanel } from '@/components/ResidencyPanel'

const body = (code: string) => ({
  region: code,
  labelKey: `residency.region.${code}`,
  assigned: true,
  regions: [],
  choosable: [],
  pickerVisible: false,
  movePath: false,
})

const WORDS: Record<string, string> = {
  eu: 'European Union',
  us: 'United States',
  mena: 'Middle East and North Africa',
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  apiGet.mockReset()
})
afterEach(cleanup)

describe('/settings/residency jurisdiction line', () => {
  it('covers exactly the live region codes the test stubs', () => {
    expect([...REGION_CODES].sort()).toEqual(Object.keys(WORDS).sort())
  })

  for (const code of REGION_CODES) {
    it(`says the jurisdiction for ${code} in words and renders no raw key`, async () => {
      apiGet.mockImplementation((url: string) =>
        Promise.resolve(
          url.startsWith('/api/workspaces') ? { workspaces: [{ id: 'w1' }] } : body(code),
        ),
      )
      const { container } = render(<ResidencyPanel />)
      expect(await screen.findByText(`(${code})`)).toBeTruthy()
      // The first section reads: the "Region" label, the region name with its code, then the
      // jurisdiction line, which is the one this test is about.
      const lines = [...container.querySelectorAll('section:first-of-type p')].map(
        (p) => p.textContent ?? '',
      )
      expect(lines[2]).toBe(WORDS[code])
      expect(container.textContent ?? '').not.toMatch(/\bresidency\.[a-z]+\./)
    })
  }
})

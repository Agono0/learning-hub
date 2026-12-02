/**
 * Hub page rules (spec 05.34, KNW-481 and KNW-482).
 */
import { describe, expect, it } from 'vitest'
import {
  HUB_AUTO_MAX,
  HUB_CANDIDATE_PAGE_SIZE,
  canLinkHubTo,
  clearHubFlag,
  hubsListing,
} from '../src/pages/hub'
import type { HubPage } from '../src/pages/hub'

const hub = (id: string, links: string[], isHub = true): HubPage => ({
  id,
  isHub,
  sections: [{ id: `${id}-s1`, title: 'Notes', links }],
})

describe('canLinkHubTo', () => {
  it('refuses a hub linking to itself', () => {
    expect(canLinkHubTo('hub-1', 'hub-1')).toBe(false)
    expect(canLinkHubTo('hub-1', 'page-2')).toBe(true)
  })
})

describe('clearHubFlag', () => {
  it('turns the flag off and keeps the content', () => {
    const before = hub('hub-1', ['page-1', 'page-2'])
    const after = clearHubFlag(before)
    expect(after.isHub).toBe(false)
    expect(after.sections).toEqual(before.sections)
    expect(after.sections).not.toBe(before.sections)
  })
})

describe('hubsListing', () => {
  it('lists every hub that holds the page, so a page can be in several', () => {
    const hubs = [
      hub('hub-1', ['page-1']),
      hub('hub-2', ['page-1', 'page-3']),
      hub('hub-3', ['page-9']),
    ]
    expect(hubsListing('page-1', hubs)).toEqual(['hub-1', 'hub-2'])
    expect(hubsListing('page-3', hubs)).toEqual(['hub-2'])
    expect(hubsListing('page-4', hubs)).toEqual([])
  })

  it('ignores a page that is no longer flagged as a hub', () => {
    const hubs = [hub('hub-1', ['page-1'], false)]
    expect(hubsListing('page-1', hubs)).toEqual([])
  })

  it('keeps the constants where the spec puts them', () => {
    expect(HUB_AUTO_MAX).toBe(100)
    expect(HUB_CANDIDATE_PAGE_SIZE).toBe(20)
  })
})

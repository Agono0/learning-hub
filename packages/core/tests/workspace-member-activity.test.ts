import { describe, expect, it } from 'vitest'
import {
  ACTIVITY_TOOLTIP,
  AUTOMATIC_ACTIONS_ON_INACTIVITY,
  canSeeActivity,
  exportActivityCell,
  readActivityMarker,
  selfView,
} from '../src/workspace/member-activity'

describe('the marker is coarse and coarsens (MLA-001 rules 1-3)', () => {
  it('reads today, yesterday and days as days', () => {
    expect(readActivityMarker({ lastActiveDay: '2026-12-02', today: '2026-12-02' })).toMatchObject({
      step: 'day',
      daysAgo: 0,
      label: 'Today',
    })
    expect(readActivityMarker({ lastActiveDay: '2026-12-01', today: '2026-12-02' })).toMatchObject({
      label: 'Yesterday',
    })
    expect(readActivityMarker({ lastActiveDay: '2026-11-28', today: '2026-12-02' })).toMatchObject({
      step: 'day',
      daysAgo: 4,
    })
  })

  it('coarsens to weeks then months, and never shows a time', () => {
    const week = readActivityMarker({ lastActiveDay: '2026-11-20', today: '2026-12-02' })
    expect(week.step).toBe('week')
    expect(week.label).toBe('1 weeks ago')
    const month = readActivityMarker({ lastActiveDay: '2026-09-01', today: '2026-12-02' })
    expect(month.step).toBe('month')
    expect(month.label).toMatch(/months ago$/)
    expect(month.label).not.toMatch(/\d{2}:\d{2}/)
  })

  it('states its own definition', () => {
    expect(ACTIVITY_TOOLTIP).toContain('read')
    expect(ACTIVITY_TOOLTIP).toContain('sign-in')
  })
})

describe('who sees it, and what an export carries (MLA-001 rules 4, 7, 8)', () => {
  it('shows the owner and admins, and a member their own only', () => {
    expect(canSeeActivity({ viewer: 'owner', viewerMemberId: 'a', subjectMemberId: 'b' })).toBe(
      true,
    )
    expect(canSeeActivity({ viewer: 'admin', viewerMemberId: 'a', subjectMemberId: 'b' })).toBe(
      true,
    )
    expect(canSeeActivity({ viewer: 'self', viewerMemberId: 'a', subjectMemberId: 'b' })).toBe(
      false,
    )
    expect(canSeeActivity({ viewer: 'self', viewerMemberId: 'a', subjectMemberId: 'a' })).toBe(true)
  })

  it('exports the coarse label and says so', () => {
    const marker = readActivityMarker({ lastActiveDay: '2026-11-20', today: '2026-12-02' })
    const cell = exportActivityCell(marker)
    expect(cell.value).toBe(marker.label)
    expect(cell.note).toContain('No finer activity')
  })

  it('lets a member read what the tool says about them', () => {
    const marker = readActivityMarker({ lastActiveDay: '2026-12-01', today: '2026-12-02' })
    expect(selfView(marker)).toEqual({ label: 'Yesterday', definition: ACTIVITY_TOOLTIP })
  })
})

describe('nothing acts on inactivity (MLA-002)', () => {
  it('has no automatic action of any kind', () => {
    expect(AUTOMATIC_ACTIONS_ON_INACTIVITY).toEqual([])
  })
})

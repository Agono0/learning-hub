/** Progressive disclosure of advanced controls (DSG-703). */
import { describe, expect, it } from 'vitest'
import {
  ALWAYS_REACHABLE,
  DESIGNER_LEVELS,
  controlsFor,
  displayLevel,
  isDesignerLevel,
  levelChangeKeepsLayout,
  levelForControl,
  raiseOffer,
  showsControl,
} from '../src/designer/levels'

describe('levels', () => {
  it('shows exactly the listed controls at each level', () => {
    expect(DESIGNER_LEVELS).toEqual(['basic', 'standard', 'advanced'])
    expect(controlsFor('basic')).toEqual([
      'add-widget',
      'move-widget',
      'resize-widget',
      'widget-settings',
      'save',
    ])
    expect(showsControl('standard', 'tidy-up')).toBe(true)
    expect(showsControl('basic', 'tidy-up')).toBe(false)
    expect(showsControl('advanced', 'config-inspect')).toBe(true)
    expect(showsControl('standard', 'config-inspect')).toBe(false)
    expect(isDesignerLevel('advanced')).toBe(true)
    expect(isDesignerLevel('expert')).toBe(false)
  })

  it('keeps a blocking accessibility fix reachable at every level', () => {
    expect(ALWAYS_REACHABLE).toContain('a11y-fix')
    for (const level of DESIGNER_LEVELS) expect(showsControl(level, 'a11y-fix')).toBe(true)
  })

  it('offers to raise the level when a higher control is used', () => {
    expect(levelForControl('config-inspect')).toBe('advanced')
    expect(raiseOffer('basic', 'align')).toEqual({ offer: true, from: 'basic', to: 'standard' })
    expect(raiseOffer('advanced', 'align')).toEqual({
      offer: false,
      from: 'advanced',
      to: 'advanced',
    })
    expect(raiseOffer('basic', 'not-a-control').offer).toBe(false)
  })

  it('never edits the layout when the level changes', () => {
    const layout = { id: 'l1', placements: 3 }
    expect(levelChangeKeepsLayout(layout, 'advanced')).toEqual(layout)
  })

  it('shows the owner level for a shared layout and the own level otherwise', () => {
    expect(displayLevel({ sharedWithMe: true, ownerLevel: 'basic', ownLevel: 'advanced' })).toBe(
      'basic',
    )
    expect(displayLevel({ sharedWithMe: false, ownerLevel: 'basic', ownLevel: 'advanced' })).toBe(
      'advanced',
    )
  })
})

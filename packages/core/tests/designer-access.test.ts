/** Shared layout access and widget locks (DSG-403). */
import { describe, expect, it } from 'vitest'
import {
  accessBadgeKey,
  canView,
  canWrite,
  effectiveAccess,
  isLayoutAccessMode,
  personalWidgetData,
  saveDenied,
  widgetLocked,
  widgetWriteDecision,
} from '../src/designer/access'

describe('modes', () => {
  it('lets edit include view and private exclude both', () => {
    expect(canView('view')).toBe(true)
    expect(canView('edit')).toBe(true)
    expect(canView('private')).toBe(false)
    expect(canWrite('edit')).toBe(true)
    expect(canWrite('view')).toBe(false)
    expect(isLayoutAccessMode('edit')).toBe(true)
    expect(isLayoutAccessMode('owner')).toBe(false)
  })

  it('never widens past the page mode', () => {
    expect(effectiveAccess('edit', 'view')).toBe('view')
    expect(effectiveAccess('view', 'edit')).toBe('view')
    expect(effectiveAccess(undefined, 'edit')).toBe('edit')
  })

  it('rejects the next save after revocation', () => {
    expect(saveDenied('view')).toBe(true)
    expect(saveDenied('edit')).toBe(false)
    expect(accessBadgeKey('view')).toBe('layout.access.view')
  })
})

describe('widget locks', () => {
  it('stops everyone below the owner and never the owner', () => {
    expect(widgetLocked(['header'], 'header')).toBe(true)
    expect(
      widgetWriteDecision({
        mode: 'edit',
        isOwner: false,
        lockedWidgets: ['header'],
        widgetId: 'header',
      }),
    ).toEqual({
      allowed: false,
      reason: 'locked-widget',
    })
    expect(
      widgetWriteDecision({
        mode: 'edit',
        isOwner: true,
        lockedWidgets: ['header'],
        widgetId: 'header',
      }).allowed,
    ).toBe(true)
    expect(
      widgetWriteDecision({ mode: 'view', isOwner: true, lockedWidgets: [], widgetId: 'x' }).reason,
    ).toBe('no-write-access')
  })
})

describe('personal widgets on a shared layout', () => {
  it('always renders the viewer own values and says so', () => {
    expect(
      personalWidgetData({ personal: true, viewerId: 'u2', ownerId: 'u1', shared: true }),
    ).toEqual({
      source: 'viewer',
      actorId: 'u2',
      note: 'shows-your-data',
    })
    expect(
      personalWidgetData({ personal: true, viewerId: 'u1', ownerId: 'u1', shared: true }).note,
    ).toBeNull()
    expect(
      personalWidgetData({ personal: false, viewerId: 'u2', ownerId: 'u1', shared: true }).source,
    ).toBe('shared')
  })
})

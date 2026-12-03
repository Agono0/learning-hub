import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WINDOW,
  MIN_WINDOW,
  ambientTargetMonitor,
  closingLastWindow,
  joinSession,
  lockViewFor,
  placementIsLocal,
  resolveBounds,
  saveBounds,
} from '../src/shell/window-bounds'
import type { BoundsMap, Monitor } from '../src/shell/window-bounds'

const monitors: Monitor[] = [{ id: 'built-in', primary: true }, { id: 'external' }]

describe('window bounds and one timer (AMB-1005)', () => {
  it('stores bounds per monitor and floors the size', () => {
    const map: BoundsMap = {}
    const saved = saveBounds(map, { monitorId: 'external', width: 100, height: 90 })
    expect(saved.external.width).toBe(MIN_WINDOW.width)
    expect(saved.external.height).toBe(MIN_WINDOW.height)
    expect(saved['built-in']).toBeUndefined()
  })

  it('keeps the other monitor layout when one is unplugged', () => {
    const map = saveBounds(saveBounds({}, { monitorId: 'built-in', width: 900, height: 700 }), {
      monitorId: 'external',
      width: 1_200,
      height: 800,
    })
    const resolved = resolveBounds(map, 'external', [monitors[0]])
    expect(resolved).toEqual({
      monitorId: 'built-in',
      width: DEFAULT_WINDOW.width,
      height: DEFAULT_WINDOW.height,
    })
    expect(map['built-in'].width).toBe(900)
    expect(map.external.width).toBe(1_200)
  })

  it('opens the ambient view where it last opened, or asks when there is a choice', () => {
    expect(ambientTargetMonitor('external', monitors)).toEqual({
      monitorId: 'external',
      ask: false,
    })
    expect(ambientTargetMonitor(null, monitors)).toEqual({ monitorId: null, ask: true })
    expect(ambientTargetMonitor(null, [monitors[0]])).toEqual({
      monitorId: 'built-in',
      ask: false,
    })
  })

  it('joins a running session instead of starting a second timer', () => {
    expect(joinSession(null, 'main')).toEqual({ owner: 'main', role: 'owner' })
    expect(joinSession('main', 'second')).toEqual({ owner: 'main', role: 'joined' })
    expect(joinSession('main', 'main')).toEqual({ owner: 'main', role: 'owner' })
  })

  it('keeps a focus lock on the window that started it', () => {
    expect(lockViewFor('main', 'main')).toBe('locked')
    expect(lockViewFor('main', 'second')).toBe('read-only')
  })

  it('ends a session on the last window only after the quit prompt, and never syncs placement', () => {
    expect(closingLastWindow()).toBe('quit-prompt')
    expect(placementIsLocal()).toBe(true)
  })
})

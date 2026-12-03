/**
 * In-app distraction budget (spec 16.67 OBS-005): one banner per screen, toasts queued rather than
 * stacked, badges only when they carry a count, and focus mode suppressing everything with a reason.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_TOASTS_QUEUED,
  MAX_TOASTS_VISIBLE,
  isCalmScreen,
  planSurfaces,
  type SurfaceRequest,
} from '../src/cognitive/distraction'

const banner = (id: string, priority = 0): SurfaceRequest => ({ id, kind: 'banner', priority })
const toast = (id: string, priority = 0): SurfaceRequest => ({ id, kind: 'toast', priority })

describe('screen budget', () => {
  it('shows one banner and reports the rest as over the limit', () => {
    const plan = planSurfaces([banner('a', 1), banner('b', 2)])
    expect(plan.banner?.id).toBe('b')
    expect(plan.suppressed).toEqual([{ id: 'a', reason: 'banner-limit' }])
  })

  it('shows one toast and queues the next ones', () => {
    const plan = planSurfaces([toast('a'), toast('b'), toast('c')])
    expect(plan.toasts).toHaveLength(MAX_TOASTS_VISIBLE)
    expect(plan.queued.map((entry) => entry.id)).toEqual(['b', 'c'])
  })

  it('drops a toast past the queue instead of holding it forever', () => {
    const requests = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => toast(id))
    const plan = planSurfaces(requests)
    expect(plan.queued).toHaveLength(MAX_TOASTS_QUEUED)
    expect(plan.suppressed.at(-1)).toEqual({ id: 'f', reason: 'toast-queue-full' })
  })

  it('renders a badge only when it carries a positive count', () => {
    const plan = planSurfaces([
      { id: 'due', kind: 'badge', count: 3 },
      { id: 'dot', kind: 'badge' },
      { id: 'zero', kind: 'badge', count: 0 },
    ])
    expect(plan.badges).toEqual([{ id: 'due', count: 3 }])
    expect(plan.suppressed.map((entry) => entry.reason)).toEqual([
      'badge-without-count',
      'badge-without-count',
    ])
  })
})

describe('focus mode', () => {
  it('hides everything and says why, keeping badges out too', () => {
    const plan = planSurfaces(
      [banner('a'), toast('b'), { id: 'c', kind: 'badge', count: 2 }],
      { focusMode: true },
    )
    expect(isCalmScreen(plan)).toBe(true)
    expect(plan.suppressed).toEqual([
      { id: 'a', reason: 'focus-mode' },
      { id: 'b', reason: 'focus-mode' },
      { id: 'c', reason: 'focus-mode' },
    ])
  })

  it('is calm with nothing asked for', () => {
    expect(isCalmScreen(planSurfaces([]))).toBe(true)
  })
})

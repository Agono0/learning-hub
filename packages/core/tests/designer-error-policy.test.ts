/** Error states in a designed surface (DSG-404). */
import { describe, expect, it } from 'vitest'
import {
  ERROR_LOG_CAP,
  WIDGET_AUTO_RETRIES,
  layoutFailurePlan,
  recordError,
  scrubInternals,
  widgetErrorCard,
  widgetRetryPolicy,
} from '../src/designer/error-policy'

describe('retry policy', () => {
  it('allows three automatic attempts and then only manual retry', () => {
    expect(WIDGET_AUTO_RETRIES).toBe(3)
    expect(widgetRetryPolicy(1)).toMatchObject({ automatic: true, offer: 'auto-retry' })
    expect(widgetRetryPolicy(2).automatic).toBe(true)
    expect(widgetRetryPolicy(3)).toEqual({ automatic: false, delayMs: null, offer: 'manual-retry' })
  })

  it('backs off as attempts grow', () => {
    expect(widgetRetryPolicy(2).delayMs).toBeGreaterThan(widgetRetryPolicy(1).delayMs as number)
  })
})

describe('error card', () => {
  it('keeps internals out of the message and hides details outside development', () => {
    const raw = 'Failed at loadWidget (/srv/app/src/widgets/chart.ts:42:7) SELECT * FROM widgets'
    expect(scrubInternals(raw)).not.toContain('/srv/app')
    expect(scrubInternals(raw)).not.toContain('SELECT')
    const card = widgetErrorCard({ code: 'widget_load_failed', message: raw, detail: 'stack' })
    expect(card.detail).toBeUndefined()
    expect(
      widgetErrorCard({ code: 'x', message: raw, detail: 'stack' }, { development: true }).detail,
    ).toBe('stack')
  })

  it('falls back to a plain sentence when scrubbing empties the message', () => {
    const card = widgetErrorCard({ code: 'x', message: 'at a (/b/c.ts:1:1)' })
    expect(card.message).toBe('This widget could not load.')
    expect(card.retryLabel).toBe('retry')
  })
})

describe('layout failure', () => {
  it('renders the last good revision, or the default when there is none', () => {
    expect(layoutFailurePlan({ parseFailed: false, lastGoodRevision: 3 })).toEqual({
      action: 'render-current',
      banner: null,
      offerReset: false,
    })
    expect(layoutFailurePlan({ parseFailed: true, lastGoodRevision: 3 })).toMatchObject({
      action: 'render-last-good',
      offerReset: true,
    })
    expect(layoutFailurePlan({ parseFailed: true, lastGoodRevision: null }).action).toBe(
      'render-default',
    )
  })
})

describe('error log', () => {
  it('groups repeats with a count and first and last time, and stays capped', () => {
    let log = recordError(
      [],
      { surface: 'layout', widgetId: 'w1', code: 'boom', message: 'first' },
      100,
    )
    log = recordError(
      log,
      { surface: 'layout', widgetId: 'w1', code: 'boom', message: 'again' },
      200,
    )
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ count: 2, firstAt: 100, lastAt: 200, message: 'again' })
    let full: ReturnType<typeof recordError> = []
    for (let i = 0; i < ERROR_LOG_CAP + 10; i += 1) {
      full = recordError(
        full,
        { surface: 'layout', widgetId: `w${i}`, code: 'boom', message: 'm' },
        i,
      )
    }
    expect(full).toHaveLength(ERROR_LOG_CAP)
    expect(full[0].widgetId).toBe(`w${ERROR_LOG_CAP + 9}`)
  })
})

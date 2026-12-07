import { describe, expect, it } from 'vitest'
import { buildErrorEvent, eventFromCrashPayload, parseStack } from '../src/telemetry/event'
import { en as settingsText } from '../src/i18n/catalogs/lanes/l3-designer-settings'

const CONFIG = { release: '0.1.0', environment: 'production' }

describe('parseStack', () => {
  it('reads V8 frames oldest-first and marks library code as not ours', () => {
    const stack = [
      'TypeError: x is not a function',
      '    at inner (/app/src/cards/grade.ts:10:5)',
      '    at outer (/app/node_modules/thing/index.js:20:6)',
    ].join('\n')
    const frames = parseStack(stack)
    expect(frames.map((frame) => frame.function)).toEqual(['outer', 'inner'])
    expect(frames[0]?.in_app).toBe(false)
    expect(frames[1]?.in_app).toBe(true)
    expect(frames[1]?.filename).toBe('/app/src/cards/grade.ts')
    expect(frames[1]?.lineno).toBe(10)
    expect(frames[1]?.colno).toBe(5)
  })

  it('reads Gecko frames', () => {
    const frames = parseStack('inner@/app/src/a.ts:10:5\nouter@/app/src/b.ts:20:6')
    expect(frames.map((frame) => frame.function)).toEqual(['outer', 'inner'])
  })

  it('strips a bundler query from a filename', () => {
    const frames = parseStack('    at fn (/app/chunk.js?v=abc:1:2)')
    expect(frames[0]?.filename).toBe('/app/chunk.js')
  })

  it('skips lines it cannot read rather than guessing', () => {
    expect(parseStack('Error: boom\n    at <anonymous>')).toEqual([])
  })
})

describe('buildErrorEvent', () => {
  it('carries frames, release, environment and no request or user', () => {
    const error = new TypeError('boom')
    error.stack = 'TypeError: boom\n    at grade (/app/src/grade.ts:3:9)'
    const event = buildErrorEvent({ error, platform: 'node', ...CONFIG })
    expect(event?.exception.values[0]?.type).toBe('TypeError')
    expect(event?.exception.values[0]?.value).toBe('boom')
    expect(event?.exception.values[0]?.stacktrace?.frames).toHaveLength(1)
    expect(event?.release).toBe('0.1.0')
    expect(event?.environment).toBe('production')
    expect(event && 'request' in event).toBe(false)
    expect(event && 'user' in event).toBe(false)
    expect(event && 'extra' in event).toBe(false)
    expect(event?.event_id).toMatch(/^[0-9a-f]{32}$/)
  })

  it('redacts an email and a token out of the message before it leaves', () => {
    const error = new Error('failed for someone@example.com with ghp_aaaaaaaaaaaaaaaaaa')
    const event = buildErrorEvent({ error, platform: 'javascript', ...CONFIG })
    const value = event?.exception.values[0]?.value ?? ''
    expect(value).not.toContain('someone@example.com')
    expect(value).not.toContain('ghp_aaaaaaaaaaaaaaaaaa')
  })

  it('keeps a route pattern as the transaction and a component as a tag', () => {
    const event = buildErrorEvent({
      error: new Error('boom'),
      platform: 'node',
      transaction: '/cards/:id',
      tags: { route: '/cards/:id', method: 'GET' },
      ...CONFIG,
    })
    expect(event?.transaction).toBe('/cards/:id')
    expect(event?.tags.route).toBe('/cards/:id')
    expect(event?.tags.method).toBe('GET')
  })
})

describe('eventFromCrashPayload', () => {
  it('turns the seam payload into the same event shape', () => {
    const event = eventFromCrashPayload(
      {
        errorName: settingsText['settings.diagnostics.level.error'],
        errorMessage: 'boom',
        stack: 'Error: boom\n    at run (/app/src/a.ts:1:2)',
        component: 'app/error',
        platform: 'web',
        appVersion: '0.1.0',
        breadcrumbs: [{ timestamp: 1, component: 'app/error' }],
        timestamp: 1_700_000_000_000,
      },
      CONFIG,
    )
    expect(event.exception.values[0]?.stacktrace?.frames).toHaveLength(1)
    expect(event.tags.component).toBe('app/error')
    expect(event.timestamp).toBe(1_700_000_000)
    expect(event.release).toBe('0.1.0')
  })
})

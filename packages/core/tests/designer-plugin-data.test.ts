/**
 * Plugin widget data access (spec 06.06 DSG-505): caps on size, items and time, no credentials off
 * the app origin, and every field as text.
 */
import { describe, expect, it } from 'vitest'
import {
  carriesMarkup,
  escapeText,
  loadPlugin,
  PLUGIN_LIMITS,
  pluginCanWrite,
  readPluginResponse,
  sendsCredentials,
  shouldRetry,
} from '../src/designer/plugin-data'

const body = (items: unknown[]): string => JSON.stringify({ items })

describe('reading a plugin response (DSG-505 rule 2)', () => {
  it('keeps title, detail and href and drops anything without a title', () => {
    const read = readPluginResponse(
      body([{ title: 'Due cards', detail: '12', href: '/decks' }, { detail: 'no title' }, 'text']),
    )
    expect(read).toEqual({
      ok: true,
      items: [{ title: 'Due cards', detail: '12', href: '/decks' }],
      truncated: false,
    })
  })

  it('truncates past 20 items with a note instead of refusing', () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ title: `item ${i}` }))
    const read = readPluginResponse(body(many))
    expect(read.ok).toBe(true)
    if (read.ok) {
      expect(read.items).toHaveLength(PLUGIN_LIMITS.maxItems)
      expect(read.truncated).toBe(true)
    }
  })

  it('refuses a body over 32 KB before parsing it', () => {
    const big = JSON.stringify({ items: [{ title: 'x'.repeat(40 * 1024) }] })
    expect(readPluginResponse(big)).toMatchObject({ ok: false, code: 'too_large' })
  })

  it('counts bytes, not characters, so a long Arabic body is capped too', () => {
    // Arabic letters are two bytes each, so 20k of them are over the 32 KB cap while 20k ASCII would fit.
    const big = JSON.stringify({ items: [{ title: 'م'.repeat(20 * 1024) }] })
    expect(readPluginResponse(big)).toMatchObject({ ok: false, code: 'too_large' })
  })

  it('refuses invalid JSON and a payload with no list', () => {
    expect(readPluginResponse('{')).toMatchObject({ ok: false, code: 'bad_json' })
    expect(readPluginResponse(JSON.stringify({ rows: [] }))).toMatchObject({
      ok: false,
      code: 'bad_shape',
    })
  })
})

describe('markup (DSG-505 rule 5)', () => {
  it('escapes markup so a field renders as characters', () => {
    expect(escapeText('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;')
    expect(escapeText('Tom & "Jerry"')).toBe('Tom &amp; &quot;Jerry&quot;')
  })

  it('reports when a field carried markup', () => {
    expect(carriesMarkup('<b>bold</b>')).toBe(true)
    expect(carriesMarkup('plain text')).toBe(false)
  })
})

describe('credentials (DSG-505 rule 4)', () => {
  it('sends the session only to the app origin', () => {
    expect(sendsCredentials('https://app.example/api/plugin', 'https://app.example')).toBe(true)
    expect(sendsCredentials('https://elsewhere.example/data', 'https://app.example')).toBe(false)
    expect(sendsCredentials('not a url', 'https://app.example')).toBe(false)
  })
})

describe('timeouts and retries (DSG-505 rule 3)', () => {
  it('retries a timeout or a network failure at most twice', () => {
    expect(shouldRetry('timeout', 1)).toBe(true)
    expect(shouldRetry('timeout', 2)).toBe(true)
    expect(shouldRetry('timeout', 3)).toBe(false)
    expect(shouldRetry('network', 1)).toBe(true)
  })

  it('never retries a refusal or an oversized body', () => {
    expect(shouldRetry('refused', 1)).toBe(false)
    expect(shouldRetry('too_large', 1)).toBe(false)
  })
})

describe('loading a descriptor (DSG-505 rules 6, 7)', () => {
  it('accepts a complete descriptor', () => {
    const load = loadPlugin({ id: 'anki', name: 'Anki bridge', version: '1.2.0' })
    expect(load.disabledReason).toBeNull()
  })

  it('disables a broken descriptor with a reason instead of dropping it', () => {
    const load = loadPlugin({ id: 'anki', name: '', version: '1.0.0' })
    expect(load.disabledReason).toContain('name')
  })

  it('disables a data address that is not a web address', () => {
    const load = loadPlugin({
      id: 'anki',
      name: 'Anki bridge',
      version: '1.0.0',
      dataHref: 'javascript:alert(1)',
    })
    expect(load.disabledReason).toContain('not a web address')
  })

  it('never lets a plugin widget write', () => {
    expect(pluginCanWrite()).toBe(false)
  })
})

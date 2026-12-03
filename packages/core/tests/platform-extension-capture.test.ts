import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  buildReaderIngest,
  captureEndpoints,
  cardFront,
  importsChromeGlobals,
  MAX_CARD_FRONT,
  pickDeckId,
} from '../src/platform-extension-capture'

const captureSource = readFileSync(
  new URL('../../../apps/extension/src/capture.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1011 extension capture', () => {
  it('acceptance 2: a 5,000-character selection produces a 1,000-character front', () => {
    expect(cardFront('x'.repeat(5000))).toHaveLength(MAX_CARD_FRONT)
    expect(cardFront('x'.repeat(5000))).toHaveLength(1000)
  })

  it('rule 3: whitespace collapses and a blank selection has no card', () => {
    expect(cardFront('  a   b \n c ')).toBe('a b c')
    expect(cardFront('   ')).toBeNull()
    expect(cardFront(undefined)).toBeNull()
  })

  it('acceptance 3: candidates are loopback first, then the web app', () => {
    expect(captureEndpoints(47615)).toEqual(['http://127.0.0.1:47615', 'http://localhost:3000'])
    expect(captureEndpoints(5000, 'http://localhost:4000')[1]).toBe('http://localhost:4000')
  })

  it('rule 4: only http(s) targets produce a reader ingest', () => {
    expect(buildReaderIngest('chrome://settings', 'x')).toBeNull()
    expect(buildReaderIngest('file:///tmp/a.html', 'x')).toBeNull()
    expect(buildReaderIngest('https://example.com', '  A title ')).toEqual({
      path: '/api/reading/ingest',
      body: { mode: 'url', url: 'https://example.com', title: 'A title' },
    })
  })

  it('rule 4: deck resolution takes the first positive id', () => {
    expect(pickDeckId({ decks: [{ id: 0 }, { id: 'x' }, { id: 7 }] })).toBe(7)
    expect(pickDeckId({ decks: [] })).toBeNull()
    expect(pickDeckId(null)).toBeNull()
  })

  it('acceptance 1: the module is chrome-free and the cap matches the shipped builder', () => {
    expect(importsChromeGlobals()).toBe(false)
    expect(captureSource).toContain(`MAX_CARD_FRONT = ${MAX_CARD_FRONT}`)
    expect(captureSource).not.toMatch(/chrome\.(storage|runtime|tabs|declarativeNetRequest)/)
  })
})

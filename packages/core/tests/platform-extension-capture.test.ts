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

/** A string with an unpaired surrogate half, which is what a mid-pair cut leaves behind. */
function hasLoneSurrogate(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1)
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true
      i += 1
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true
    }
  }
  return false
}

describe('PLAT-1011 extension capture', () => {
  it('acceptance 2: a 5,000-character selection produces a 1,000-character front', () => {
    expect(cardFront('x'.repeat(5000))).toHaveLength(MAX_CARD_FRONT)
    expect(cardFront('x'.repeat(5000))).toHaveLength(1000)
  })

  it('rule 3: the cap never cuts a character in half', () => {
    // One plain character plus 600 astral ones is 1,201 units, so a plain cut at 1,000 ends on the
    // first half of a pair and leaves a lone surrogate in the card front.
    const front = cardFront('a' + '\u{1F642}'.repeat(600))
    expect(front).toHaveLength(MAX_CARD_FRONT - 1)
    expect(hasLoneSurrogate(front ?? '')).toBe(false)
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

  it('acceptance 1: the module is chrome-free and the shipped builder uses its cap', () => {
    expect(importsChromeGlobals()).toBe(false)
    // The extension imports the cap from this module and re-exports it, so the two cannot drift:
    // it must not go back to declaring its own copy of the number.
    expect(captureSource).toMatch(
      /import \{[\s\S]*?\bMAX_CARD_FRONT\b[\s\S]*?\} from '@learning-hub\/core\/platform-extension-capture\/index'/,
    )
    expect(captureSource).toContain('export { MAX_CARD_FRONT')
    expect(captureSource).not.toMatch(/MAX_CARD_FRONT\s*=\s*\d+/)
    expect(captureSource).not.toMatch(/chrome\.(storage|runtime|tabs|declarativeNetRequest)/)
  })
})

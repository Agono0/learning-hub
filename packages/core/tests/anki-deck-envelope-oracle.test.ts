import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  HUB_DECK_KIND,
  HUB_DECK_VERSION,
  exportDeckToJSON,
  parseHubDeckJson,
} from '../src/anki-export'

/**
 * The oracle: the envelope schemas this module used to validate a deck with,
 * kept verbatim. `parseHubDeckJson` is the only way in, so the comparison runs
 * through it: a deck is accepted exactly when the oracle accepted it, and a
 * refusal names the same field.
 */
const hubDeckCardOracle = z.object({
  type: z.string().min(1),
  content: z.unknown(),
  tags: z.array(z.string()).optional(),
})

const hubDeckOracle = z.object({
  kind: z.literal(HUB_DECK_KIND),
  version: z.number().int(),
  name: z.string().min(1),
  cards: z.array(hubDeckCardOracle),
})

const cases: { name: string; text: string }[] = [
  {
    name: 'an empty deck',
    text: JSON.stringify({ kind: HUB_DECK_KIND, version: 1, name: 'D', cards: [] }),
  },
  {
    name: 'a deck with one basic card',
    text: JSON.stringify({
      kind: HUB_DECK_KIND,
      version: HUB_DECK_VERSION,
      name: 'D',
      cards: [{ type: 'basic', content: { front: 'a', back: 'b' } }],
    }),
  },
  {
    name: 'the wrong kind',
    text: JSON.stringify({ kind: 'other', version: 1, name: 'D', cards: [] }),
  },
  {
    name: 'a fractional version',
    text: JSON.stringify({ kind: HUB_DECK_KIND, version: 1.5, name: 'D', cards: [] }),
  },
  {
    name: 'a string version',
    text: JSON.stringify({ kind: HUB_DECK_KIND, version: '1', name: 'D', cards: [] }),
  },
  {
    name: 'an empty name',
    text: JSON.stringify({ kind: HUB_DECK_KIND, version: 1, name: '', cards: [] }),
  },
  {
    name: 'cards that are not an array',
    text: JSON.stringify({ kind: HUB_DECK_KIND, version: 1, name: 'D', cards: 'none' }),
  },
  {
    name: 'a card with an empty type',
    text: JSON.stringify({
      kind: HUB_DECK_KIND,
      version: 1,
      name: 'D',
      cards: [{ type: '', content: {} }],
    }),
  },
  {
    name: 'a card with no content key, which the envelope requires',
    text: JSON.stringify({
      kind: HUB_DECK_KIND,
      version: 1,
      name: 'D',
      cards: [{ type: 'basic' }],
    }),
  },
  {
    name: 'a card whose content key is null, which is a value',
    text: JSON.stringify({
      kind: HUB_DECK_KIND,
      version: 1,
      name: 'D',
      cards: [{ type: 'basic', content: null }],
    }),
  },
  {
    name: 'a card with numeric tags',
    text: JSON.stringify({
      kind: HUB_DECK_KIND,
      version: 1,
      name: 'D',
      cards: [{ type: 'basic', content: {}, tags: [1] }],
    }),
  },
  {
    name: 'an unknown top-level key, which is dropped',
    text: JSON.stringify({ kind: HUB_DECK_KIND, version: 1, name: 'D', cards: [], extra: true }),
  },
  {
    name: 'an unknown card key, which is dropped',
    text: JSON.stringify({
      kind: HUB_DECK_KIND,
      version: 1,
      name: 'D',
      cards: [{ type: 'basic', content: {}, note: 'x' }],
    }),
  },
  { name: 'a deck that is not an object', text: '[]' },
  { name: 'a deck that is null', text: 'null' },
]

function refusalPath(text: string): string | null {
  try {
    parseHubDeckJson(text)
    return null
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const match = /mismatch at "([^"]*)"/.exec(message)
    return match ? match[1]! : '?'
  }
}

describe('anki-export: the deck envelope against the zod schemas it replaced', () => {
  it('agrees on acceptance and on the field a refusal names', () => {
    for (const { name, text } of cases) {
      const expected = hubDeckOracle.safeParse(JSON.parse(text))
      const actualPath = refusalPath(text)
      expect(actualPath === null, name).toBe(expected.success)
      if (!expected.success && actualPath !== null) {
        const first = expected.error.issues[0]
        expect(actualPath, name).toBe((first?.path ?? []).map(String).join('.'))
      }
    }
  })

  it('still round-trips a deck it exported', () => {
    const deck = exportDeckToJSON({
      name: 'Deck',
      cards: [{ type: 'basic', content: { front: 'a', back: 'b' }, tags: ['t'] }],
    })
    const parsed = parseHubDeckJson(JSON.stringify(deck))
    expect(parsed.name).toBe('Deck')
    expect(parsed.cards).toHaveLength(1)
    expect(parsed.cards[0]!.tags).toEqual(['t'])
    expect(parsed.invalidCardIndices).toEqual([])
  })

  it('refuses a deck that is not JSON at all', () => {
    expect(() => parseHubDeckJson('not json')).toThrow(/not valid JSON/)
  })
})

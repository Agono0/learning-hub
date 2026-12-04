/**
 * A published version carries the publisher's one line when they wrote one (UPN-001), and carries
 * no key at all when they did not - so a reader can tell "no note" from "an empty note".
 */
import { describe, expect, it } from 'vitest'
import { createChannel, publishUpdate } from '../src/share-channels/engine'

const base = () =>
  createChannel({
    channelId: 'c1',
    type: 'deck',
    title: 'Spanish',
    authorHandle: 'ann',
    visibility: 'link',
    items: [{ id: 'a', content: { front: 'hola' } }],
    now: '2026-01-01T00:00:00.000Z',
  })

describe('publishUpdate and the update note', () => {
  it('puts the prepared note on the version it publishes', () => {
    const next = publishUpdate(
      base(),
      [{ id: 'a', content: { front: 'hola' } }],
      'Update',
      undefined,
      'fixed two answers',
    )
    const version = next.versions[next.versions.length - 1]
    expect(version.updateNote).toBe('fixed two answers')
  })

  it('writes no note key when the publisher wrote none', () => {
    const next = publishUpdate(
      base(),
      [{ id: 'a', content: { front: 'hola' } }],
      'Update',
      undefined,
      null,
    )
    const version = next.versions[next.versions.length - 1]
    expect('updateNote' in version).toBe(false)
  })

  it('keeps the manifest valid: a note over the cap is refused by the schema, not stored', () => {
    expect(() =>
      publishUpdate(
        base(),
        [{ id: 'a', content: { front: 'hola' } }],
        'Update',
        undefined,
        'x'.repeat(141),
      ),
    ).toThrow()
  })
})

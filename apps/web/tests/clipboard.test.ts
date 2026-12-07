import { describe, expect, it } from 'vitest'
import {
  copyText,
  readCapabilities,
  shareOrCopy,
  writeClipboardText,
  type ClipboardDeps,
} from '../src/lib/clipboard'

const full = { asyncClipboard: true, richClipboard: true, webShare: true }

function deps(overrides: Partial<ClipboardDeps> = {}): ClipboardDeps {
  return {
    capabilities: full,
    writeText: async () => {},
    writeRich: async () => {},
    share: async () => {},
    ...overrides,
  }
}

describe('web clipboard (PLAT-087)', () => {
  it('reads capabilities without inventing one that is missing', () => {
    expect(readCapabilities({ navigator: {} })).toEqual({
      asyncClipboard: false,
      richClipboard: false,
      webShare: false,
    })
    const caps = readCapabilities({
      navigator: { clipboard: { writeText: () => {} }, share: () => {} },
    })
    expect(caps.asyncClipboard).toBe(true)
    expect(caps.webShare).toBe(true)
  })

  it('writes plain text and clears a pairing code on a timer', async () => {
    const written: string[] = []
    const timers: number[] = []
    const outcome = await copyText(
      'PAIR-1234',
      'pairing-code',
      deps({
        writeText: async (text) => {
          written.push(text)
        },
        setTimer: (fn, ms) => {
          timers.push(ms)
          fn()
          return 0
        },
      }),
    )
    expect(outcome).toEqual({ wrote: 'plain', fallback: null, clearsInMs: 60_000 })
    expect(written).toEqual(['PAIR-1234', ''])
    expect(timers).toEqual([60_000])
  })

  it('never schedules a clear for an ordinary copy', async () => {
    const outcome = await copyText('hello', 'ordinary', deps())
    expect(outcome.clearsInMs).toBeNull()
    expect(outcome.wrote).toBe('rich')
  })

  it('offers the selection prompt when the async API is absent', async () => {
    const outcome = await copyText(
      'hello',
      'ordinary',
      deps({ capabilities: { asyncClipboard: false, richClipboard: false, webShare: false } }),
    )
    expect(outcome).toEqual({ wrote: 'none', fallback: 'selection-prompt', clearsInMs: null })
  })

  it('turns a refused write into a manual paste, not an exception', async () => {
    const outcome = await copyText(
      'hello',
      'ordinary',
      deps({
        writeText: async () => {
          throw new Error('denied')
        },
        writeRich: async () => {
          throw new Error('denied')
        },
      }),
    )
    expect(outcome).toEqual({ wrote: 'none', fallback: 'manual-paste', clearsInMs: null })
  })

  it('shares when it can and copies when the sheet is refused', async () => {
    expect(await shareOrCopy('hi', deps())).toBe('shared')
    const refused = await shareOrCopy(
      'hi',
      deps({
        share: async () => {
          throw new Error('dismissed')
        },
      }),
    )
    expect(refused).toBe('copied')
    const nowhere = await shareOrCopy(
      'hi',
      deps({ capabilities: { asyncClipboard: false, richClipboard: false, webShare: false } }),
    )
    expect(nowhere).toBe('unavailable')
  })
})

describe('writeClipboardText: says whether the copy landed', () => {
  it('resolves true only after the async write settled', async () => {
    const written: string[] = []
    const ok = await writeClipboardText('abc', {
      navigator: {
        clipboard: {
          writeText: async (text) => {
            await Promise.resolve()
            written.push(text)
          },
        },
      },
      legacyCopy: () => {
        throw new Error('legacy copy must not run when the write worked')
      },
    })
    expect(ok).toBe(true)
    expect(written).toEqual(['abc'])
  })

  it('does not throw where navigator.clipboard is undefined (plain-http origin)', async () => {
    expect(await writeClipboardText('abc', { navigator: {}, legacyCopy: () => false })).toBe(false)
  })

  it('falls back to the selection copy when the API is absent and reports its result', async () => {
    expect(await writeClipboardText('abc', { navigator: {}, legacyCopy: () => true })).toBe(true)
  })

  it('reports false when the write is denied and the fallback fails too', async () => {
    const denied = {
      clipboard: {
        writeText: async () => {
          throw new DOMException('denied', 'NotAllowedError')
        },
      },
    }
    expect(await writeClipboardText('abc', { navigator: denied, legacyCopy: () => false })).toBe(
      false,
    )
  })

  it('uses the fallback after a denied write, and a throwing fallback is still just false', async () => {
    const denied = {
      clipboard: {
        writeText: async () => {
          throw new Error('denied')
        },
      },
    }
    expect(await writeClipboardText('abc', { navigator: denied, legacyCopy: () => true })).toBe(true)
    expect(
      await writeClipboardText('abc', {
        navigator: denied,
        legacyCopy: () => {
          throw new Error('boom')
        },
      }),
    ).toBe(false)
  })
})

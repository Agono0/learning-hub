import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyToClipboard } from '../src/lib/share-links'

afterEach(() => vi.unstubAllGlobals())

describe('copyToClipboard (spec 25/12 PLAT-173)', () => {
  it('uses the async clipboard API when it works', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await copyToClipboard('abc')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('abc')
  })

  it('falls back to a selection copy when the API is denied', async () => {
    const area = {
      value: '',
      setAttribute: vi.fn(),
      select: vi.fn(),
      remove: vi.fn(),
      style: {} as Record<string, string>,
    }
    const body = { appendChild: vi.fn(), removeChild: vi.fn() }
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    })
    vi.stubGlobal('document', {
      createElement: () => area,
      body,
      execCommand: vi.fn().mockReturnValue(true),
    })
    expect(await copyToClipboard('xyz')).toBe(true)
    expect(area.value).toBe('xyz')
    expect(area.remove).toHaveBeenCalled()
  })

  it('reports false when both paths fail', async () => {
    vi.stubGlobal('navigator', {})
    vi.stubGlobal('document', {
      createElement: () => {
        throw new Error('no dom')
      },
    })
    expect(await copyToClipboard('q')).toBe(false)
  })
})

// @vitest-environment happy-dom
/**
 * A video block comes back where this device left it (BLK-052.4).
 *
 * The rules live in core (`blocks/playback`); this proves the block actually uses them: the seek
 * on load, the floor the block's own start time sets, and the write on pause.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))

import { MediaBlock } from '../../src/components/pages/editor/renderers/MediaBlock'
import type { BlockRenderProps } from '../../src/components/pages/editor/contract'

/**
 * The key the module writes under, asserted here rather than imported: a stored position outlives a
 * deploy, so the string is a contract, and a test that imports it cannot notice it changing.
 */
const PLAYBACK_MEMORY_STORAGE_KEY = 'lh.editor.playback-positions'

const SRC = 'assets/talk.mp4'

const card = (over: Record<string, unknown> = {}) => ({
  kind: 'media',
  mediaKind: 'video',
  src: SRC,
  external: false,
  host: '',
  alt: '',
  caption: '',
  width: null,
  align: 'start',
  href: null,
  startAt: null,
  page: null,
  name: '',
  size: null,
  ...over,
})

const props = (meta: Record<string, unknown>): BlockRenderProps =>
  ({
    source: '',
    dir: 'ltr',
    meta,
    activate: () => {},
    readOnly: true,
    // A media block draws no nested blocks, so there is no map here: null says so.
    renderers: null,
  }) as unknown as BlockRenderProps

const stored = (at: number, duration: number) =>
  JSON.stringify({ [SRC]: { at, duration, savedAt: new Date().toISOString() } })

/** Mount the block with a video element that reports a 100 second length. */
const mount = (meta: Record<string, unknown> = card()) => {
  const { container } = render(<MediaBlock {...props(meta)} />)
  const el = container.querySelector('video') as HTMLVideoElement
  Object.defineProperty(el, 'duration', { configurable: true, value: 100 })
  return el
}

describe('a video block remembers its position', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  it('seeks to the remembered position when the metadata arrives', () => {
    window.localStorage.setItem(PLAYBACK_MEMORY_STORAGE_KEY, stored(42, 100))
    const el = mount()
    fireEvent(el, new Event('loadedmetadata'))
    expect(el.currentTime).toBe(42)
  })

  it('starts at the top when there is nothing remembered', () => {
    const el = mount()
    fireEvent(el, new Event('loadedmetadata'))
    expect(el.currentTime).toBe(0)
  })

  it('never rewinds past the start time the block asks for', () => {
    window.localStorage.setItem(PLAYBACK_MEMORY_STORAGE_KEY, stored(12, 100))
    const el = mount(card({ startAt: 30 }))
    fireEvent(el, new Event('loadedmetadata'))
    expect(el.currentTime).toBe(30)
  })

  it('remembers the position when the reader pauses', () => {
    const el = mount()
    el.currentTime = 55
    fireEvent(el, new Event('pause'))
    const raw = JSON.parse(window.localStorage.getItem(PLAYBACK_MEMORY_STORAGE_KEY) ?? '{}')
    expect(raw[SRC]).toMatchObject({ at: 55, duration: 100 })
  })
})

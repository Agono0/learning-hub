/**
 * EmbedBlock: a frame that never loads must not leave a blank box (#3832, BLK-267 rules 2 and 4).
 *
 * Two states around the frame are pinned here. A frame whose box is still far below the viewport is
 * not created at all: the block holds its own space and the frame mounts when the box comes near.
 * And a mounted frame that never fires `load` - a provider that refuses framing, a blocked host -
 * falls back to the link card instead of sitting as an empty rectangle with no explanation, while a
 * frame that does load keeps its frame.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import EmbedBlock, {
  EMBED_LOAD_TIMEOUT_MS,
} from '../../src/components/pages/editor/renderers/EmbedBlock'
import { LEGACY_EN } from '@learning-hub/core/i18n/catalogs/legacy-en'
import type { BlockRenderProps } from '../../src/components/pages/editor/contract'

/** The fallback's sentence, from the catalog rather than typed here. */
const FAILED = LEGACY_EN['editor.render.embed.failed']

const target = {
  provider: 'vimeo',
  url: 'https://vimeo.com/123456789',
  src: 'https://player.vimeo.com/video/123456789',
  sandbox: 'allow-scripts allow-same-origin allow-presentation',
  aspect: 16 / 9,
}

const meta: BlockRenderProps['meta'] = {
  kind: 'embed',
  url: target.url,
  provider: target.provider,
  target,
  height: null,
}

const props = {
  source: '',
  dir: 'ltr' as const,
  meta,
  activate: () => {},
  readOnly: false,
  renderers: null,
}

const originalObserver = (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver

/** An IntersectionObserver that reports what it was told, so a test can scroll the box into view. */
class FakeObserver {
  static instances: FakeObserver[] = []
  readonly root = null
  readonly rootMargin = ''
  readonly thresholds: number[] = []
  observed: Element[] = []
  private readonly callback: IntersectionObserverCallback
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    FakeObserver.instances.push(this)
  }
  observe(element: Element): void {
    this.observed.push(element)
  }
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
  reveal(): void {
    this.callback(
      this.observed.map(
        (target) => ({ target, isIntersecting: true }) as IntersectionObserverEntry,
      ),
      this as unknown as IntersectionObserver,
    )
  }
}

beforeEach(() => {
  FakeObserver.instances = []
  ;(globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = FakeObserver
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  ;(globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = originalObserver
})

describe('EmbedBlock lazy mount', () => {
  it('holds the space without a frame while the box is far off screen, then mounts it', () => {
    // The block's box sits 5000px down a page whose viewport is ~700px: no frame yet.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 5000,
      bottom: 5300,
      left: 0,
      right: 600,
      width: 600,
      height: 300,
      x: 0,
      y: 5000,
      toJSON: () => ({}),
    } as DOMRect)
    const { container } = render(<EmbedBlock {...props} />)
    expect(container.querySelector('iframe')).toBeNull()
    const placeholder = container.querySelector('[data-embed-placeholder]')
    expect(placeholder).not.toBeNull()
    expect(FakeObserver.instances).toHaveLength(1)

    act(() => FakeObserver.instances[0]!.reveal())

    expect(container.querySelector('iframe')).not.toBeNull()
    expect(container.querySelector('[data-embed-placeholder]')).toBeNull()
  })
})

describe('EmbedBlock failed frame', () => {
  it('falls back to the link card when the frame never loads', async () => {
    // The watchdog is captured rather than waited on: happy-dom's window.setTimeout is not the
    // global fake timers replace, and eight real seconds is not a test.
    const armed: (() => void)[] = []
    vi.spyOn(window, 'setTimeout').mockImplementation(((fn: () => void) => {
      armed.push(fn)
      return 0
    }) as unknown as typeof window.setTimeout)
    const { container } = render(<EmbedBlock {...props} />)
    await act(async () => FakeObserver.instances[0]!.reveal())
    expect(container.querySelector('iframe')).not.toBeNull()
    expect(armed.length).toBeGreaterThan(0)

    act(() => armed.forEach((fire) => fire()))

    expect(container.querySelector('iframe')).toBeNull()
    const card = container.querySelector(`a[href="${target.url}"]`)
    expect(card).not.toBeNull()
    expect(card!.textContent).toContain(FAILED)
    expect(card!.textContent).toContain(target.provider)
  })

  it('keeps the frame when the load does arrive, however slow', async () => {
    const { container } = render(<EmbedBlock {...props} />)
    await act(async () => FakeObserver.instances[0]!.reveal())
    const frame = container.querySelector('iframe')!
    act(() => {
      fireEvent.load(frame)
    })
    expect(container.querySelector('iframe')).not.toBeNull()
    expect(container.textContent).not.toContain(FAILED)
  })
})

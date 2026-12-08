/**
 * An embed mounts its frame near the viewport, and falls back to a link when the frame fails
 * (BLK-267 rules 2 and 4).
 *
 * Rule 2: an iframe costs a request and a paint whether or not anyone scrolls to it, so the block
 * draws a placeholder that reserves the frame's box and mounts the frame when it comes within a
 * screen of the viewport. Rule 4: an iframe reports `error` for a refused document and nothing at
 * all for a host that never answers, so a frame that has not loaded after the watchdog window draws
 * the link card instead of an empty hole.
 *
 * The fallback is a real card, not a hidden frame: the reader gets the address and an open link.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EmbedBlock } from '@/components/pages/editor/renderers/EmbedBlock'
import type { BlockRenderProps } from '@/components/pages/editor/contract'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const TARGET = {
  provider: 'YouTube',
  url: 'https://www.youtube.com/watch?v=abc',
  src: 'https://www.youtube.com/embed/abc',
  sandbox: 'allow-scripts allow-same-origin',
  aspect: 16 / 9,
}

function meta(target: BlockRenderProps['meta']['target'] = TARGET): BlockRenderProps['meta'] {
  return {
    kind: 'embed',
    url: 'https://www.youtube.com/watch?v=abc',
    provider: 'YouTube',
    target,
    height: null,
  }
}

function draw(target = TARGET) {
  return render(
    <EmbedBlock
      source=""
      dir="ltr"
      meta={meta(target)}
      activate={() => {}}
      readOnly
      renderers={null}
    />,
  )
}

/** A stand-in observer that records the callback and intersects only when told to. */
function stubObserver() {
  const callbacks: IntersectionObserverCallback[] = []
  class Observer {
    constructor(cb: IntersectionObserverCallback) {
      callbacks.push(cb)
    }
    observe() {}
    disconnect() {}
    unobserve() {}
    takeRecords() {
      return []
    }
    readonly root = null
    readonly rootMargin = ''
    readonly thresholds: number[] = []
  }
  vi.stubGlobal('IntersectionObserver', Observer)
  return {
    intersect() {
      for (const cb of callbacks) {
        cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
      }
    },
    get registered() {
      return callbacks.length
    },
  }
}

describe('an embed mounts its frame near the viewport', () => {
  it('draws a placeholder, not a frame, before the box comes near the viewport', () => {
    const observer = stubObserver()
    const { container } = draw()

    expect(observer.registered).toBe(1)
    expect(container.querySelector('iframe')).toBeNull()
    expect(container.querySelector('[data-embed-placeholder]')).not.toBeNull()
  })

  it('mounts the frame when the placeholder comes near the viewport', () => {
    const observer = stubObserver()
    const { container } = draw()

    act(() => observer.intersect())

    const frame = container.querySelector('iframe')!
    expect(frame).not.toBeNull()
    expect(container.querySelector('[data-embed-placeholder]')).toBeNull()
    // The attributes BLK-053 asks for travel with the frame itself.
    expect(frame.getAttribute('src')).toBe(TARGET.src)
    expect(frame.getAttribute('sandbox')).toBe(TARGET.sandbox)
    expect(frame.getAttribute('referrerpolicy')).toBe('no-referrer')
    expect(frame.getAttribute('loading')).toBe('lazy')
  })

  it('mounts at once where there is no observer, so the frame is never withheld', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { container } = draw()

    expect(container.querySelector('iframe')).not.toBeNull()
  })
})

describe('a failed embed falls back to the link card', () => {
  it('draws the link card when the frame reports an error', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { container } = draw()
    const frame = container.querySelector('iframe')!
    expect(frame).not.toBeNull()

    act(() => {
      fireEvent.error(frame)
    })

    expect(container.querySelector('iframe')).toBeNull()
    expect(screen.getByRole('link', { name: /youtube/i }).getAttribute('href')).toBe(TARGET.url)
  })

  it('draws the link card when the frame never loads', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    vi.useFakeTimers()
    const { container } = draw()
    expect(container.querySelector('iframe')).not.toBeNull()

    act(() => {
      vi.advanceTimersByTime(8_000)
    })

    expect(container.querySelector('iframe')).toBeNull()
    expect(screen.getByRole('link').getAttribute('href')).toBe(TARGET.url)
  })
})

/**
 * SplitText still splits and still animates after it stopped importing gsap directly.
 *
 * The component used to import gsap, its two plugins and the react hook at module scope and
 * register them there. It now asks the shared loader for them inside a client effect, which is a
 * different code path: the gate being green says the import moved, not that the letters move. So
 * this renders the component, waits for the chunk, and reads the DOM gsap actually wrote.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

;(globalThis as unknown as { React: typeof React }).React = React

import SplitText from '../../src/components/reactbits/SplitText/SplitText'

afterEach(cleanup)

describe('SplitText', () => {
  it('splits the text into characters once the gsap chunk arrives', async () => {
    const { container } = render(<SplitText text="Animate me" trigger="load" duration={0.4} />)
    await waitFor(
      () => {
        expect(container.querySelectorAll('.split-char').length).toBeGreaterThan(1)
      },
      { timeout: 5000 },
    )
  })

  it('leaves gsap-written transforms on the characters, so they actually move', async () => {
    const { container } = render(<SplitText text="Animate me" trigger="load" duration={0.4} />)
    await waitFor(
      () => {
        const chars = Array.from(container.querySelectorAll<HTMLElement>('.split-char'))
        const moved = chars.filter(
          (c) => c.style.transform !== '' || c.style.opacity !== '' || c.style.willChange !== '',
        )
        expect(moved.length).toBeGreaterThan(0)
      },
      { timeout: 5000 },
    )
  })

  it('shows the text instead of leaving it hidden', async () => {
    const { container } = render(<SplitText text="Animate me" trigger="load" duration={0.4} />)
    const parent = container.firstElementChild as HTMLElement
    await waitFor(() => expect(parent.style.visibility).not.toBe('hidden'), { timeout: 5000 })
  })
})

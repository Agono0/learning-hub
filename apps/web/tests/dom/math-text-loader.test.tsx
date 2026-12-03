/**
 * The one path the seam-based test cannot reach: MathText with no `renderer` prop, which is how
 * every caller in the app uses it. The component imports KaTeX with a dynamic `import()` the first
 * time a face holds maths, so this renders a real card, waits for that chunk, and asserts the
 * formula arrives - the loader path itself, in a DOM, with the real module rather than a stub.
 */
import React from 'react'
import { render, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MathText } from '../../src/ui/MathText'

describe('MathText loads its own renderer', () => {
  it('typesets a formula through the real dynamic import, with no renderer passed', async () => {
    const { container } = render(<MathText text="What is $x^2$?" />)

    // Before the chunk lands the card is never blank: it shows the stored string, delimiters and all.
    expect(container.textContent).toContain('$x^2$')

    await waitFor(() => expect(container.querySelector('.katex')).not.toBeNull(), {
      timeout: 20_000,
    })

    expect(container.querySelector('.katex-mathml')).not.toBeNull()
    expect(container.textContent).not.toContain('$x^2$')
  })
})

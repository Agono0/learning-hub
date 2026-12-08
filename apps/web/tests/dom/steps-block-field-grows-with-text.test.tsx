/**
 * A step's field re-measures itself when its text changes (#3963).
 *
 * `StepsBlock`'s field grows from `scrollHeight` in an effect whose list is `[value]`. The body reads
 * the textarea through a ref and never reads `value`, so Biome reports it as "more dependencies than
 * necessary". `value` is the text that changed, which is the whole trigger.
 *
 * jsdom gives every element a `scrollHeight` of 0, so the getter is replaced here with one the test
 * moves between renders. If `value` were dropped from the list the second render would not re-run the
 * effect and the box would keep the height of the previous text.
 *
 * Render test only; nothing was run when this file was written.
 */
import React, { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import type { Step } from '@learning-hub/core/blocks/steps'
import { StepsBlock } from '../../src/components/pages/designer/StepsBlock'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))

afterEach(cleanup)

function Harness() {
  const [steps, setSteps] = useState<Step[]>([{ text: '', done: false }])
  return <StepsBlock steps={steps} locale="en" editable onChange={setSteps} />
}

describe('StepsBlock', () => {
  it('re-measures a step field when its text changes', () => {
    let measured = 40
    Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
      configurable: true,
      get: () => measured,
    })

    const { container } = render(<Harness />)
    const field = container.querySelector('[data-step-text]') as HTMLTextAreaElement
    expect(field.style.height).toBe('40px')

    measured = 80
    fireEvent.change(field, { target: { value: 'one line\ntwo lines' } })
    expect(field.style.height).toBe('80px')
  })
})

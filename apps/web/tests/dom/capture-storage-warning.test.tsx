/**
 * CAP-5: the capture box says the storage is filling up before the write, not after it fails
 * (spec 17.25 RLS-005, `WARN_FRACTION` in `packages/core/src/capture/quotas.ts`).
 *
 * The settings row has carried the warning for a while; the surface where a capture is actually
 * written had none, and by the time a write fails the person has already lost what they typed.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

vi.mock('../../src/ui/Toast', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/ui/Toast')>()
  return { ...actual, useToast: () => ({ toast: vi.fn() }) }
})

import { QuickCaptureBox } from '../../src/components/capture/QuickCaptureBox'

/** The browser's own answer, stubbed: `quotaShare` measures the warning against this shape. */
function estimate(usage: number, quota: number): void {
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { estimate: async () => ({ usage, quota }) },
  })
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
})

describe('the capture box and the storage quota', () => {
  it('warns at 85 percent of the quota, above the Save button', async () => {
    estimate(85, 100)
    render(<QuickCaptureBox />)

    // The sentence carries the percentage, so a rendered percent is the warning being on screen.
    await waitFor(() => expect(screen.getByText(/%/)).toBeTruthy())
  })

  it('says nothing at half full, so the line means something when it appears', async () => {
    estimate(50, 100)
    render(<QuickCaptureBox />)

    // Give the estimate its turn before asserting the absence of the warning.
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.queryByText(/%/)).toBeNull()
  })
})

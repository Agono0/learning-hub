import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

// Reduced motion: the bubble appears in its final state. happy-dom cannot finish the entrance
// animation and reports its cancel on unmount as an unhandled error.
vi.mock('@/lib/motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/motion')>()),
  motionOK: () => false,
}))

afterEach(cleanup)

const view = (open?: boolean) => (
  <TooltipProvider>
    <Tooltip open={open}>
      <TooltipTrigger asChild>
        <button type="button">zq-trigger</button>
      </TooltipTrigger>
      <TooltipContent className="zq-extra">zq-tip</TooltipContent>
    </Tooltip>
  </TooltipProvider>
)

describe('Tooltip', () => {
  it('mounts no bubble while closed', () => {
    render(view(false))
    expect(screen.queryByRole('tooltip')).toBeNull()
    expect(document.body.textContent).not.toContain('zq-tip')
  })

  it('shows the bubble in its final state when open, with the caller class appended', () => {
    render(view(true))
    const bubble = document.querySelector('.panel-elevated') as HTMLElement
    expect(bubble).toBeTruthy()
    expect(bubble.className).toContain('zq-extra')
    expect(screen.getByRole('tooltip').textContent).toContain('zq-tip')
  })

  it('describes the trigger by the bubble, so the name stays the caller\'s', () => {
    render(view(true))
    const trigger = screen.getByText('zq-trigger')
    expect(trigger.getAttribute('aria-describedby')).toBeTruthy()
    expect(trigger.tagName).toBe('BUTTON')
  })
})

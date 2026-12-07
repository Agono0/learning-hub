/**
 * COL-038 approvals panel: it shows where the page's current version stands, a reviewer can approve,
 * a rejection needs a comment, and a page whose version moved on says it needs approval again.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const request = vi.fn()
vi.mock('../../src/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => request(...args),
}))
vi.mock('../../src/motion', () => ({
  MotionSurface: ({ children, as: _as, id: _id, ...rest }: Record<string, unknown>) => (
    <section {...(rest as object)}>{children as React.ReactNode}</section>
  ),
}))

import { PageApprovals } from '../../src/components/pages/PageApprovals'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? `${key} ${JSON.stringify(params)}` : key

const status = (over: Record<string, unknown> = {}) => ({
  approved: [],
  rejected: [],
  required: 1,
  satisfied: false,
  changedSinceApproval: false,
  blocksPublish: true,
  ...over,
})
const ME = 'actor-me'
const rule = { requiredApprovals: 1, reviewerIds: [ME], selfApproval: true }

beforeEach(() => request.mockReset())
afterEach(cleanup)

const mount = (readOnly = false) =>
  render(<PageApprovals workspaceId="w1" pageId="p1" readOnly={readOnly} t={t} />)

describe('PageApprovals', () => {
  it('says no approval is needed when the page has no rule', async () => {
    request.mockResolvedValueOnce({ me: ME, rule: null, status: status({ blocksPublish: false }) })
    mount()
    expect(await screen.findByText('approvals.ui.noRule')).toBeTruthy()
    expect(screen.queryByText('approvals.ui.approve')).toBeNull()
  })

  it('lets a reviewer approve and reloads the state', async () => {
    request
      .mockResolvedValueOnce({ me: ME, rule, status: status() })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        me: ME,
        rule,
        status: status({ approved: [ME], satisfied: true, blocksPublish: false }),
      })
    mount()
    fireEvent.click(await screen.findByText('approvals.ui.approve'))
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('reviews/approvals', 'w1', 'POST', {
        pageId: 'p1',
        decision: 'approved',
        comment: null,
      }),
    )
    expect(await screen.findByText('approvals.ui.satisfied')).toBeTruthy()
  })

  it('needs a comment before a rejection can be sent', async () => {
    request.mockResolvedValueOnce({ me: ME, rule, status: status() })
    mount()
    fireEvent.click(await screen.findByText('approvals.ui.reject'))
    const send = screen.getByText('approvals.ui.sendReject') as HTMLButtonElement
    expect(send.disabled).toBe(true)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Needs sources' } })
    expect(send.disabled).toBe(false)
  })

  it('tells the author the page needs approval again after an edit', async () => {
    request.mockResolvedValueOnce({ me: ME, rule, status: status({ changedSinceApproval: true }) })
    mount()
    expect(await screen.findByText('approvals.ui.changed')).toBeTruthy()
  })

  it('offers the rule control when the route says the reader may set the rule', async () => {
    request.mockResolvedValueOnce({ me: ME, rule: null, status: status(), canSetRule: true })
    mount()
    expect(await screen.findByText('approvals.ui.addRule')).toBeTruthy()
  })

  it('hides the rule control from a reader who may not set it (5722)', async () => {
    // Setting the rule stays with the owner: a member sees the rule and the approvals, not a
    // button whose POST would answer 403.
    request.mockResolvedValueOnce({ me: ME, rule: null, status: status(), canSetRule: false })
    mount()
    await screen.findByText('approvals.ui.noRule')
    expect(screen.queryByText('approvals.ui.addRule')).toBeNull()
  })

  it('shows no controls on a read-only page', async () => {
    request.mockResolvedValueOnce({ me: ME, rule, status: status() })
    mount(true)
    await screen.findByText('approvals.ui.reviewers {"names":"actor-me"}')
    expect(screen.queryByText('approvals.ui.approve')).toBeNull()
    expect(screen.queryByText('approvals.ui.editRule')).toBeNull()
  })
})

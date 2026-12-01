import { describe, expect, it } from 'vitest'
import {
  answererView,
  billingFooter,
  queueOwnership,
  recordReply,
  triageReply,
} from '../src/billing/replies'

describe('where replies to billing mail go (RPL-001 and RPL-002)', () => {
  it('refuses a no-reply billing address and states the expectation', () => {
    expect(() =>
      billingFooter({ replyAddress: 'no-reply@example.com', responseWindow: '1 business day' }),
    ).toThrow(/never comes from a no-reply/)
    const footer = billingFooter({
      replyAddress: 'billing@example.com',
      responseWindow: '1 business day',
    })
    expect(footer.noReply).toBe(false)
    expect(footer.footer.expectationLine).toContain('A person reads this address')
    expect(footer.footer.responseWindow).toBe('1 business day')
  })

  it('names the queue owner and cadence', () => {
    expect(queueOwnership({ owner: 'the billing team', cadence: 'twice a day' }).line).toContain(
      'An unread billing queue is worse',
    )
  })

  it('matches a reply to its workspace by the mail identifiers', () => {
    const triaged = triageReply({
      fromAddress: 'Accounts@Customer.example',
      identifiers: [{ workspaceId: 'w1', addresses: ['accounts@customer.example'] }],
    })
    expect(triaged.matched).toBe(true)
    if (!triaged.matched) throw new Error('expected a match')
    expect(triaged.workspaceId).toBe('w1')
    expect(triaged.queueEntry).toBe(true)
  })

  it('sends an unmatched reply to a person rather than dropping it', () => {
    const triaged = triageReply({ fromAddress: 'someone@else.example', identifiers: [] })
    expect(triaged.matched).toBe(false)
    if (triaged.matched) throw new Error('expected no match')
    expect(triaged.handledByHuman).toBe(true)
    expect(triaged.line).toContain('dropping it is the worst')
  })

  it('shows the answerer billing state and never content', () => {
    const view = answererView()
    expect(view.shows).toContain('amounts')
    expect(view.never).toContain('card numbers')
    expect(view.never).toContain('workspace content')
  })

  it('flags a footer window that operations never agreed to, and records the thread', () => {
    const agrees = recordReply({
      workspaceId: 'w1',
      actorId: 'sup-1',
      at: '2026-06-02T00:00:00Z',
      responseWindow: '1 business day',
      runbookWindow: '1 business day',
    })
    expect(agrees.windowAgrees).toBe(true)
    expect(agrees.audit.action).toBe('billing.reply_received')
    const disagrees = recordReply({
      workspaceId: 'w1',
      actorId: 'sup-1',
      at: '2026-06-02T00:00:00Z',
      responseWindow: '4 hours',
      runbookWindow: '1 business day',
    })
    expect(disagrees.windowAgrees).toBe(false)
    expect(disagrees.line).toContain('lie on letterhead')
  })
})

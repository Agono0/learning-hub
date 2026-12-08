/**
 * The access review screen's copy contracts: the counts it prints come from the payload rather than
 * a literal, the seven limits paint as sentences rather than as key names, and the two rows a review
 * must never flatten - the owner, and a guest - say what they are.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { AccessReviewView, type ReviewPayload } from '../../src/components/AccessReviewView'

const ownerRow = {
  actorId: 'actor-owner',
  displayName: 'Owner Person',
  role: 'owner' as const,
  isGuest: false,
  isOwner: true,
  manageableCount: 3,
  answer: 'no_answer' as const,
  silent: true,
  readOnly: true,
  readOnlyReason: 'owner' as const,
  decision: 'keep' as const,
  decisionLine: null,
  recommendation: false,
  applies: false,
}

const guestRow = {
  actorId: 'actor-guest',
  displayName: 'actor-guest',
  role: null,
  isGuest: true,
  isOwner: false,
  manageableCount: 0,
  answer: 'no_answer' as const,
  silent: true,
  readOnly: false,
  readOnlyReason: null,
  decision: 'keep' as const,
  decisionLine: null,
  recommendation: false,
  applies: false,
}

const payload = (overrides: Partial<ReviewPayload> = {}): ReviewPayload => ({
  ok: true,
  workspaceId: 'ws-1',
  workspaceName: 'Alpha',
  workspaceArchived: false,
  scope: { kind: 'workspace' },
  startedAtMs: Date.UTC(2026, 11, 8, 9, 0),
  scheduleDays: 90,
  silentCount: 2,
  rows: [ownerRow, guestRow],
  limitKeys: [],
  reviewer: { actorId: 'actor-owner', isOwner: true, canManageMembers: true },
  canStart: true,
  startReason: null,
  ...overrides,
})

const view = (data: ReviewPayload) =>
  render(<AccessReviewView locale="en" data={data} failed={false} />)

afterEach(cleanup)

describe('the people who have not answered', () => {
  it('prints the count the payload carries, in the plural that count asks for', () => {
    view(payload({ silentCount: 2 }))
    expect(screen.getByTestId('access-review-silent').textContent).toBe('2 people have not answered')
    cleanup()
    view(payload({ silentCount: 1 }))
    expect(screen.getByTestId('access-review-silent').textContent).toBe('1 person has not answered')
  })
})

describe('the seven limits', () => {
  it('paints each one as a sentence, never as its key', () => {
    view(payload())
    const items = screen.getByTestId('access-review-limits').querySelectorAll('li')
    expect(items).toHaveLength(7)
    for (const item of items) {
      const text = item.textContent ?? ''
      expect(text).not.toContain('access.review.limit.')
      expect(text.length).toBeGreaterThan(0)
    }
  })
})

describe('the rows a review must not flatten', () => {
  it('keeps the owner outside the review', () => {
    view(payload())
    expect(
      screen.getByText('The owner is outside the review. Only a transfer changes an owner.'),
    ).toBeTruthy()
  })

  it('marks a guest as a guest', () => {
    view(payload())
    // The badge, and the role line's fallback for a principal with no member row.
    expect(screen.getAllByText('Guest').length).toBeGreaterThan(0)
  })
})

describe('why a review cannot start', () => {
  it('states the archive when the workspace is archived', () => {
    view(payload({ startReason: 'archived', workspaceArchived: true, canStart: false }))
    expect(
      screen.getByText('This workspace is archived, so a review cannot start.'),
    ).toBeTruthy()
    expect(screen.queryByText('Starting a review needs the member management capability.')).toBeNull()
  })

  it('states the capability when the reviewer lacks it', () => {
    view(payload({ startReason: 'member_management_required', canStart: false }))
    expect(
      screen.getByText('Starting a review needs the member management capability.'),
    ).toBeTruthy()
  })
})

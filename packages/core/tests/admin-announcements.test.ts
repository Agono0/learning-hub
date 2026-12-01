import { describe, expect, it } from 'vitest'
import {
  ANNOUNCEMENT_BODY_CAP,
  bannerFor,
  deliveryStates,
  dismiss,
  emailOption,
  preferenceNote,
  publish,
  publishLimits,
  type Announcement,
} from '../src/admin/announcements'

function announcement(over: Partial<Announcement> = {}): Announcement {
  return {
    id: 'ann-1',
    workspaceId: 'w1',
    authorId: 'owner-1',
    authorName: 'Ahmed',
    title: 'Maintenance on Saturday',
    body: 'The app will be read-only from 02:00 to 04:00.',
    expiresAt: null,
    createdAt: '2026-06-01T09:00:00Z',
    emailed: false,
    ...over,
  }
}

describe('workspace announcements (ANC-001 to ANC-003)', () => {
  it('publishes a banner with the author and date, replacing the live one', () => {
    const first = publish({
      workspaceId: 'w1',
      authorId: 'owner-1',
      authorName: 'Ahmed',
      title: 'Maintenance on Saturday',
      body: 'Read-only 02:00 to 04:00.',
      expiresAt: null,
      createdAt: '2026-06-01T09:00:00Z',
      live: [],
    })
    expect(first.ok).toBe(true)
    if (!first.ok) throw new Error('expected a publish')
    expect(first.banner.author).toBe('Ahmed')
    expect(first.banner.date).toBe('2026-06-01T09:00:00Z')
    expect(first.replacedId).toBeNull()

    const second = publish({
      workspaceId: 'w1',
      authorId: 'owner-1',
      authorName: 'Ahmed',
      title: 'New term starts Monday',
      body: 'Welcome back.',
      expiresAt: null,
      createdAt: '2026-06-02T09:00:00Z',
      live: [announcement()],
    })
    expect(second.ok).toBe(true)
    if (!second.ok) throw new Error('expected a publish')
    expect(second.replacedId).toBe('ann-1')
  })

  it('refuses an empty title and a body over the cap', () => {
    const noTitle = publish({
      workspaceId: 'w1',
      authorId: 'owner-1',
      authorName: 'Ahmed',
      title: '   ',
      body: 'x',
      expiresAt: null,
      createdAt: '2026-06-01T09:00:00Z',
      live: [],
    })
    expect(noTitle.ok).toBe(false)
    const tooLong = publish({
      workspaceId: 'w1',
      authorId: 'owner-1',
      authorName: 'Ahmed',
      title: 'Long one',
      body: 'x'.repeat(ANNOUNCEMENT_BODY_CAP + 1),
      expiresAt: null,
      createdAt: '2026-06-01T09:00:00Z',
      live: [],
    })
    expect(tooLong.ok).toBe(false)
    if (tooLong.ok) throw new Error('expected a refusal')
    expect(tooLong.reason).toContain('2000')
  })

  it('hides the banner for a member who dismissed it and for an expired one, keeping the copy', () => {
    const dismissed = dismiss({ memberId: 'm1', dismissedBy: [] })
    expect(dismissed.dismissedBy).toEqual(['m1'])
    expect(dismissed.stillInNoticeList).toBe(true)
    expect(
      bannerFor({
        announcement: announcement(),
        memberId: 'm1',
        dismissedBy: dismissed.dismissedBy,
        now: '2026-06-02T00:00:00Z',
      }).show,
    ).toBe(false)
    const expired = bannerFor({
      announcement: announcement({ expiresAt: '2026-06-05T00:00:00Z' }),
      memberId: 'm2',
      dismissedBy: [],
      now: '2026-06-06T00:00:00Z',
    })
    expect(expired.show).toBe(false)
    expect(expired.reason).toBe('expired')
    expect(
      bannerFor({
        announcement: announcement(),
        memberId: 'm2',
        dismissedBy: [],
        now: '2026-06-02T00:00:00Z',
      }).show,
    ).toBe(true)
  })

  it('mails only current members, never retroactively, with the announcement and nothing else', () => {
    const mailed = emailOption({
      ticked: true,
      members: [
        { id: 'm1', joinedAt: '2026-05-01T00:00:00Z' },
        { id: 'm2', joinedAt: '2026-06-03T00:00:00Z' },
      ],
      publishedAt: '2026-06-02T00:00:00Z',
      workspaceName: 'Nile Study',
      announcement: announcement(),
    })
    expect(mailed.willEmail).toBe(true)
    expect(mailed.recipientCount).toBe(1)
    expect(mailed.retroactive).toBe(false)
    expect(mailed.content?.subject).toContain('Nile Study')
    expect(mailed.content?.body).toContain('Ahmed')

    const quiet = emailOption({
      ticked: false,
      members: [{ id: 'm1', joinedAt: '2026-05-01T00:00:00Z' }],
      publishedAt: '2026-06-02T00:00:00Z',
      workspaceName: 'Nile Study',
      announcement: announcement(),
    })
    expect(quiet.willEmail).toBe(false)
    expect(quiet.content).toBeNull()
  })

  it('shows delivery counts and states the preference interaction', () => {
    expect(deliveryStates({ sent: 10, delivered: 9, bounced: 1 }).line).toBe(
      '10 sent, 9 delivered, 1 bounced.',
    )
    expect(preferenceNote().line).toContain('do not silence an announcement')
  })

  it('caps emailed announcements, keeps them in the workspace, and treats an edit as a new publish', () => {
    const under = publishLimits({ emailedInWindow: 2, windowLimit: 5 })
    expect(under.allowed).toBe(true)
    expect(under.line).toContain('2 of 5')
    const over = publishLimits({ emailedInWindow: 5, windowLimit: 5 })
    expect(over.allowed).toBe(false)
    expect(over.line).toContain('Publish as a banner only')
    expect(over.outOfWorkspace).toBe(false)
    expect(over.editCreatesNew).toBe(true)
  })
})

/**
 * The announcements surface, through the write path it uses.
 *
 * The rule tests already pin publish/banner/record. This pins the two things the screen depends on:
 * the value it stores is a value the settings registry accepts, and what it shows afterwards is what
 * the rule says about that stored value.
 */
import { describe, expect, it } from 'vitest'
import { decideSettingWrite } from '../src/workspace/settings'
import {
  ANNOUNCEMENT_BODY_MAX,
  announcementRecord,
  bannerState,
  publishAnnouncement,
  type Announcement,
} from '../src/workspace/announcements'

const base = {
  actorIsOwner: true,
  actorId: 'm-owner',
  authorName: 'Ahmed',
  publishedOn: '2026-12-03',
}

describe('publishing from the console', () => {
  it('publishes, and the value the screen stores is one the registry accepts', () => {
    const decision = publishAnnouncement({
      ...base,
      id: 'a1',
      title: 'Exam week',
      body: 'Sessions move to 6pm.',
      expiresOn: '2026-12-20',
      liveAnnouncementId: null,
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.signedWithAuthorAndDate).toBe(true)
    expect(decision.replacesLiveBanner).toBeNull()
    const stored = { live: decision.announcement, record: [] }
    expect(
      decideSettingWrite({
        key: 'workspace.announcement',
        value: stored,
        currentValue: null,
        planId: 'free',
      }),
    ).toEqual({ allowed: true, reason: null, needsConfirmation: false })
  })

  it('replaces the banner and keeps the one it replaced in the record', () => {
    const first = publishAnnouncement({
      ...base,
      id: 'a1',
      title: 'First',
      body: 'One.',
      expiresOn: null,
      liveAnnouncementId: null,
    })
    if (!first.ok) throw new Error('first publish refused')
    const second = publishAnnouncement({
      ...base,
      id: 'a2',
      title: 'Second',
      body: 'Two.',
      expiresOn: null,
      liveAnnouncementId: first.announcement.id,
    })
    if (!second.ok) throw new Error('second publish refused')
    expect(second.replacesLiveBanner).toBe('a1')
    const stored = { live: second.announcement, record: [first.announcement] }
    const record = announcementRecord({
      announcements: [stored.live, ...stored.record],
    })
    expect(record.entries.map((entry) => entry.title)).toEqual(['Second', 'First'])
    expect(record.dismissalDeletesNothing).toBe(true)
    expect(
      decideSettingWrite({
        key: 'workspace.announcement',
        value: stored,
        currentValue: null,
        planId: 'free',
      }).allowed,
    ).toBe(true)
  })

  it('refuses an over-long body, and the registry refuses the same entry', () => {
    const refused = publishAnnouncement({
      ...base,
      id: 'a3',
      title: 'Too long',
      body: 'x'.repeat(ANNOUNCEMENT_BODY_MAX + 1),
      expiresOn: null,
      liveAnnouncementId: null,
    })
    expect(refused.ok).toBe(false)
    const stored = {
      live: {
        id: 'a3',
        title: 'Too long',
        body: 'x'.repeat(ANNOUNCEMENT_BODY_MAX + 1),
        authorName: 'Ahmed',
        publishedOn: '2026-12-03',
        expiresOn: null,
      },
      record: [],
    }
    const written = decideSettingWrite({
      key: 'workspace.announcement',
      value: stored,
      currentValue: null,
      planId: 'free',
    })
    expect(written.allowed).toBe(false)
    expect(written.reason).toContain('body')
  })

  it('refuses an unsigned announcement, and shows the banner only while it is live and undismissed', () => {
    expect(
      publishAnnouncement({
        ...base,
        authorName: '   ',
        id: 'a4',
        title: 'Anon',
        body: 'Someone said it.',
        expiresOn: null,
        liveAnnouncementId: null,
      }).ok,
    ).toBe(false)
    const live: Announcement = {
      id: 'a5',
      title: 'Live',
      body: 'Body.',
      authorName: 'Ahmed',
      publishedOn: '2026-12-03',
      expiresOn: '2026-12-05',
    }
    expect(
      bannerState({ announcement: live, dismissedByMember: false, today: '2026-12-04' }).show,
    ).toBe(true)
    const expired = bannerState({
      announcement: live,
      dismissedByMember: false,
      today: '2026-12-06',
    })
    expect(expired.show).toBe(false)
    expect(expired.stillInNoticeList).toBe(true)
    const dismissed = bannerState({
      announcement: live,
      dismissedByMember: true,
      today: '2026-12-04',
    })
    expect(dismissed.show).toBe(false)
    expect(dismissed.stillInNoticeList).toBe(true)
  })
})

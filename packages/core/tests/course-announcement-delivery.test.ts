import { en as copyCatalog1 } from '../src/i18n/catalogs/lanes/l3-designer-settings'
/** Announcement delivery, levels, withdrawal window and content limits (LMS-194, 196 to 199). */
import { describe, expect, it } from 'vitest'
import {
  ANNOUNCEMENT_LEVELS,
  ANNOUNCEMENT_WITHDRAW_WINDOW_MS,
  DELIVERY_RECORD_FIELDS,
  announcementComposerOffers,
  announcementWarnings,
  changeNoticeBilingual,
  countDeliveries,
  decideAnnouncementDelivery,
  nextPersonTime,
  parseAnnouncementLevel,
  personHHMM,
  withdrawalOpen,
  type AnnouncementDeliveryInput,
} from '../src/courses/announcements'
import { defaultNotificationPrefs } from '../src/notification-center'

// Cairo in January is UTC+2, so Date#getTimezoneOffset() is -120.
const CAIRO = -120
const base = (over: Partial<AnnouncementDeliveryInput> = {}): AnnouncementDeliveryInput => ({
  kind: 'routine',
  level: 'all',
  prefs: defaultNotificationPrefs(),
  now: new Date('2026-01-15T10:00:00Z'), // 12:00 in Cairo
  tzOffsetMinutes: CAIRO,
  deliveredToday: 0,
  permission: 'granted',
  ...over,
})

describe('delivery goes through the notification center and records a reason', () => {
  it("delivers at midday with the center's own decision", () => {
    const d = decideAnnouncementDelivery(base())
    expect(d).toMatchObject({
      decision: 'deliver',
      push: true,
      reason: copyCatalog1['notif.decision.deliver'],
    })
    expect(d.deliverAt?.toISOString()).toBe('2026-01-15T10:00:00.000Z')
  })

  it("holds a push in quiet hours until they end in the learner's own zone, not the server's", () => {
    // 21:30Z is 23:30 in Cairo, inside 22:00 to 08:00. It ends at 08:00 Cairo, 06:00Z next day.
    const d = decideAnnouncementDelivery(base({ now: new Date('2026-01-15T21:30:00Z') }))
    expect(d.push).toBe(true)
    expect(d.reasonId).toBe('held')
    expect(d.deliverAt?.toISOString()).toBe('2026-01-16T06:00:00.000Z')
    expect(personHHMM(d.deliverAt!, CAIRO)).toBe('08:00')
    // The same instant for a learner in UTC-5 is 16:30, so nothing is held.
    const ny = decideAnnouncementDelivery(
      base({ now: new Date('2026-01-15T21:30:00Z'), tzOffsetMinutes: 300 }),
    )
    expect(ny.reasonId).toBeNull()
    expect(ny.deliverAt?.toISOString()).toBe('2026-01-15T21:30:00.000Z')
  })

  it('delivers after a do-not-disturb preset expires instead of dropping it', () => {
    const prefs = { ...defaultNotificationPrefs(), doNotDisturbUntil: '2026-01-15T12:00:00.000Z' }
    const d = decideAnnouncementDelivery(base({ prefs }))
    expect(d.push).toBe(true)
    expect(d.reasonId).toBe('held')
    expect(d.deliverAt?.toISOString()).toBe('2026-01-15T12:00:00.000Z')
  })

  it('holds past quiet hours that begin when do-not-disturb ends', () => {
    // DND ends 19:30Z = 21:30 Cairo; quiet hours begin at 22:00, so a later DND end lands inside.
    const prefs = { ...defaultNotificationPrefs(), doNotDisturbUntil: '2026-01-15T20:30:00.000Z' }
    const d = decideAnnouncementDelivery(base({ prefs }))
    expect(d.deliverAt?.toISOString()).toBe('2026-01-16T06:00:00.000Z')
  })

  it('does not push without notification permission, and says so', () => {
    for (const permission of ['denied', 'unknown'] as const) {
      const d = decideAnnouncementDelivery(base({ permission }))
      expect(d).toMatchObject({ push: false, deliverAt: null, reasonId: 'no_permission' })
      expect(d.reason).toContain('no push was attempted')
    }
  })

  it('refuses honestly when the center refuses: master off and the daily cap', () => {
    const off = { ...defaultNotificationPrefs(), masterEnabled: false }
    expect(decideAnnouncementDelivery(base({ prefs: off })).push).toBe(false)
    const cap = decideAnnouncementDelivery(base({ deliveredToday: 8 }))
    expect(cap).toMatchObject({ decision: 'suppress_cap', push: false })
    expect(cap.reason).toBe('Daily notification cap reached')
  })
})

describe('the per-course level (LMS-198)', () => {
  it('parses only the three levels', () => {
    expect([...ANNOUNCEMENT_LEVELS]).toEqual(['all', 'important', 'none'])
    expect(parseAnnouncementLevel('none')).toBe('none')
    expect(parseAnnouncementLevel('quiet')).toBeNull()
  })

  it('level none sends no push for a routine announcement and names why', () => {
    const d = decideAnnouncementDelivery(base({ level: 'none' }))
    expect(d).toMatchObject({ push: false, reasonId: 'level_none', deliverAt: null })
    expect(d.reason).toContain('course page')
  })

  it('level none still delivers a material-change notice, with the exception as its reason', () => {
    const d = decideAnnouncementDelivery(base({ level: 'none', kind: 'material_change' }))
    expect(d).toMatchObject({ push: true, reasonId: 'material_exception' })
    expect(d.reason).toContain('what you were promised')
  })

  it('important only lets an important one through and holds back a routine one', () => {
    expect(decideAnnouncementDelivery(base({ level: 'important' })).reasonId).toBe(
      'level_important',
    )
    expect(decideAnnouncementDelivery(base({ level: 'important', kind: 'important' })).push).toBe(
      true,
    )
  })

  it('the exception does not skip quiet hours: it is held like any other push', () => {
    const d = decideAnnouncementDelivery(
      base({ level: 'none', kind: 'material_change', now: new Date('2026-01-15T21:30:00Z') }),
    )
    expect(d.deliverAt?.toISOString()).toBe('2026-01-16T06:00:00.000Z')
  })
})

describe('person-clock helpers', () => {
  it("finds the next time the person's clock reads a value, at least a moment ahead", () => {
    const from = new Date('2026-01-15T06:00:00Z') // 08:00 Cairo exactly
    expect(nextPersonTime(from, '08:00', CAIRO).toISOString()).toBe('2026-01-15T06:00:00.000Z')
    expect(nextPersonTime(new Date('2026-01-15T06:00:30Z'), '08:00', CAIRO).toISOString()).toBe(
      '2026-01-16T06:00:00.000Z',
    )
  })
})

describe('withdrawal window (LMS-196 rule 1)', () => {
  it('is open for 24 hours and closed after, with a fake clock', () => {
    const posted = 1_000_000
    expect(withdrawalOpen(posted, posted + ANNOUNCEMENT_WITHDRAW_WINDOW_MS)).toBe(true)
    expect(withdrawalOpen(posted, posted + ANNOUNCEMENT_WITHDRAW_WINDOW_MS + 1)).toBe(false)
  })
})

describe('what an announcement may not carry (LMS-197)', () => {
  it('warns on an email address and on a phone number, and not on a date or a year', () => {
    expect(announcementWarnings('Write to sam@example.com')).toEqual(['email'])
    expect(announcementWarnings('Call +20 100 123 4567 today')).toEqual(['phone'])
    expect(announcementWarnings('Both: a@b.co and 0100 123 4567').sort()).toEqual([
      'email',
      'phone',
    ])
    expect(announcementWarnings('Exam on 2026-01-15, room B2, 40 seats')).toEqual([])
    expect(announcementWarnings('')).toEqual([])
  })

  it('offers no recipient picker, no mark or name field, no attachment, no draft, no receipt', () => {
    expect(announcementComposerOffers()).toEqual({
      recipientPicker: false,
      templateFields: [],
      autoName: false,
      attachments: false,
      savedDrafts: false,
      readReceipt: false,
      acknowledgement: false,
    })
  })
})

describe('delivery is recorded and reading is not (LMS-199)', () => {
  it('has no field named for opening, seeing or reading', () => {
    for (const f of DELIVERY_RECORD_FIELDS) expect(f).not.toMatch(/read|open|seen|view|ack/i)
  })

  it('counts deliveries by outcome and labels nothing as readers', () => {
    const now = 1000
    const counts = countDeliveries(
      [
        { push: true, deliverAt: 500, decidedAt: 0, decision: 'deliver' },
        { push: true, deliverAt: 5000, decidedAt: 0, decision: 'deliver' },
        { push: false, deliverAt: null, decidedAt: 0, decision: 'suppress_master' },
        { push: false, deliverAt: null, decidedAt: 0, decision: 'suppress_channel' },
      ],
      4,
      now,
    )
    expect(counts).toEqual({ recipients: 4, sent: 1, held: 1, inAppOnly: 1, suppressed: 1 })
  })
})

describe('the generated notice in both languages (LMS-195)', () => {
  const change = {
    kind: 'archive' as const,
    courseTitle: 'Drawing',
    summary: 'the course was retired',
    loses: 'new lessons',
    stays: 'your work',
    effectiveOn: '2026-02-01',
    enrolledCount: 3,
    summaryAr: 'تم إسقاط الدورة',
    losesAr: 'الدروس الجديدة',
    staysAr: 'أعمالك',
  }
  it('is built from the record in English and Arabic, and a no-impact change makes none', () => {
    const n = changeNoticeBilingual(change)!
    expect(n.title).toBe('Course archived')
    expect(n.titleAr).toBe('تمت أرشفة الدورة')
    expect(n.body).toContain('Drawing: the course was retired.')
    expect(n.body).toContain('Drawing: تم إسقاط الدورة.')
    expect(n.body).toContain('2026-02-01')
    expect(changeNoticeBilingual({ ...change, enrolledCount: 0 })).toBeNull()
  })
})

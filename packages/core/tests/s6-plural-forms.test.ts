/**
 * PLR-1 (section 6 board #2065): the counted messages section 6 shipped as fixed forms now select on
 * their count, in English (one, other) and Arabic (all six categories).
 *
 * The lane files are imported directly, so the proof does not wait for the section's catalog
 * registration. Three checks: every message is valid for its locale, every count argument the
 * plural gate watches (`count`, `n`, `total`, `num`) selects through a plural block, and the four
 * messages named on the board render the right form at each Arabic category.
 */
import { describe, expect, it } from 'vitest'
import { formatMessage, validateMessage } from '../src/i18n/index'
import { en as bulkEn } from '../src/i18n/catalogs/lanes/bulk-share-S6-U'
import { ar as bulkAr } from '../src/i18n/catalogs/lanes/bulk-share-S6-U.ar'
import { en as editorEn } from '../src/i18n/catalogs/lanes/editor-prefs-S6-C'
import { ar as editorAr } from '../src/i18n/catalogs/lanes/editor-prefs-S6-C.ar'
import { en as termsEn } from '../src/i18n/catalogs/lanes/l18-terms-glossary-S6-I'
import { ar as termsAr } from '../src/i18n/catalogs/lanes/l18-terms-glossary-S6-I.ar'
import { en as inkEn } from '../src/i18n/catalogs/lanes/l6-ink-S6-H'
import { ar as inkAr } from '../src/i18n/catalogs/lanes/l6-ink-S6-H.ar'
import { en as regionsEn } from '../src/i18n/catalogs/lanes/l6-ink-zones-S6-Q'
import { ar as regionsAr } from '../src/i18n/catalogs/lanes/l6-ink-zones-S6-Q.ar'
import { en as notesEn } from '../src/i18n/catalogs/lanes/l6-ink-zones-S6-T'
import { ar as notesAr } from '../src/i18n/catalogs/lanes/l6-ink-zones-S6-T.ar'
import { en as shellEn } from '../src/i18n/catalogs/lanes/s6d-page-shell'
import { ar as shellAr } from '../src/i18n/catalogs/lanes/s6d-page-shell.ar'
import { en as rulesEn } from '../src/i18n/catalogs/lanes/s6e-workspace-rules'
import { ar as rulesAr } from '../src/i18n/catalogs/lanes/s6e-workspace-rules.ar'
import { en as operatorEn } from '../src/i18n/catalogs/lanes/s6f-operator-console'
import { ar as operatorAr } from '../src/i18n/catalogs/lanes/s6f-operator-console.ar'
import { en as areasEn } from '../src/i18n/catalogs/lanes/s6j-product-areas'
import { ar as areasAr } from '../src/i18n/catalogs/lanes/s6j-product-areas.ar'
import { en as inboxEn } from '../src/i18n/catalogs/lanes/s6m-inbox'
import { ar as inboxAr } from '../src/i18n/catalogs/lanes/s6m-inbox.ar'

const EN: Record<string, string> = Object.assign(
  {},
  bulkEn,
  editorEn,
  termsEn,
  inkEn,
  regionsEn,
  notesEn,
  shellEn,
  rulesEn,
  operatorEn,
  areasEn,
  inboxEn,
)
const AR: Record<string, string> = Object.assign(
  {},
  bulkAr,
  editorAr,
  termsAr,
  inkAr,
  regionsAr,
  notesAr,
  shellAr,
  rulesAr,
  operatorAr,
  areasAr,
  inboxAr,
)

/** Keys that now select on their count. The call site passes the count under this argument. */
const COUNTED: Record<string, string> = {
  'bulkShare.selected': 'count',
  'bulkShare.confirmAnyone': 'count',
  'bulkShare.submit': 'count',
  'bulkShare.done': 'count',
  'bulkShare.skipped': 'count',
  'editor.paste.refused': 'count',
  'editor.paste.newer': 'count',
  'terms.card.made': 'count',
  'terms.course.count': 'count',
  'nearby.health.stage': 'count',
  'nearby.conflicts.count': 'count',
  'graph.edges.count': 'count',
  'l6.ink.regions.count': 'total',
  'l6.ink.regions.notesCount': 'count',
  's6d.bulk.confirmTitle': 'count',
  's6d.bulk.done': 'count',
  's6d.merge.combined': 'count',
  's6d.merge.conflicts': 'count',
  's6d.split.preview': 'count',
  's6d.split.done': 'count',
  's6e.rules.members.boundary': 'count',
  's6e.rules.activity.days': 'count',
  's6e.rules.terms.accepted': 'total',
  's6e.mail.sends': 'count',
  's6f.operator.counts': 'total',
  'planShare.view.completion': 'total',
  'planShare.view.coverage': 'total',
  's6m.inbox.selected': 'count',
}

const PARAMS = {
  deck: 'Biology',
  action: 'Archive',
  limit: 50,
  conflicts: 2,
  refused: 1,
  shown: 3,
  done: 4,
  covered: 5,
  accepted: 2,
  version: 3,
  percent: 40,
  stage: 'Merge',
  max: 20,
}

describe('section 6 counted messages select on their count (PLR-1)', () => {
  for (const [key, arg] of Object.entries(COUNTED)) {
    it(`${key} is a plural on {${arg}} in English and Arabic`, () => {
      const en = EN[key]
      const ar = AR[key]
      expect(en, `${key} en`).toBeTruthy()
      expect(ar, `${key} ar`).toBeTruthy()
      expect(en).toContain(`{${arg}, plural,`)
      expect(ar).toContain(`{${arg}, plural,`)
      expect(validateMessage('en', en)).toEqual([])
      expect(validateMessage('ar', ar)).toEqual([])
      for (const n of [0, 1, 2, 3, 11, 100]) {
        for (const [locale, template] of [
          ['en', en],
          ['ar', ar],
        ] as const) {
          const out = formatMessage(template, { ...PARAMS, [arg]: n }, locale)
          expect(out, `${key} ${locale} ${n}`).not.toMatch(/[{}]|#/)
        }
      }
    })
  }

  it('the retired singular key is gone, one message carries both forms', () => {
    expect(EN['terms.card.made.one']).toBeUndefined()
    expect(AR['terms.card.made.one']).toBeUndefined()
  })

  it('terms.card.made (board PLR-1) renders every Arabic category', () => {
    const out = [0, 1, 2, 3, 11, 100].map((count) =>
      formatMessage(AR['terms.card.made'], { count, deck: 'D' }, 'ar'),
    )
    expect(out).toEqual([
      'لم تُضف أي بطاقة إلى D.',
      'أُضيفت بطاقة واحدة إلى D.',
      'أُضيفت بطاقتان إلى D.',
      'أُضيفت 3 بطاقات إلى D.',
      'أُضيفت 11 بطاقة إلى D.',
      'أُضيفت 100 بطاقة إلى D.',
    ])
    expect(formatMessage(EN['terms.card.made'], { count: 1, deck: 'D' }, 'en')).toBe(
      '1 card added to D.',
    )
    expect(formatMessage(EN['terms.card.made'], { count: 4, deck: 'D' }, 'en')).toBe(
      '4 cards added to D.',
    )
  })

  it('s6e.rules.activity.days (board PLR-1) renders every Arabic category', () => {
    const out = [0, 1, 2, 3, 11, 100].map((count) =>
      formatMessage(AR['s6e.rules.activity.days'], { count }, 'ar'),
    )
    expect(out).toEqual([
      'قبل 0 أيام',
      'قبل يوم',
      'قبل يومين',
      'قبل 3 أيام',
      'قبل 11 يومًا',
      'قبل 100 يوم',
    ])
    expect(formatMessage(EN['s6e.rules.activity.days'], { count: 1 }, 'en')).toBe('1 day ago')
    expect(formatMessage(EN['s6e.rules.activity.days'], { count: 6 }, 'en')).toBe('6 days ago')
  })

  it('s6e.rules.terms.accepted (board PLR-1) agrees with the member total', () => {
    const p = { version: 2, accepted: 1 }
    expect(formatMessage(EN['s6e.rules.terms.accepted'], { ...p, total: 1 }, 'en')).toBe(
      'Version 2: 1 of 1 member accepted it.',
    )
    expect(formatMessage(EN['s6e.rules.terms.accepted'], { ...p, total: 7 }, 'en')).toBe(
      'Version 2: 1 of 7 members accepted it.',
    )
    expect(formatMessage(AR['s6e.rules.terms.accepted'], { ...p, total: 2 }, 'ar')).toBe(
      'الإصدار 2: وافق عليه 1 من عضوين.',
    )
    expect(formatMessage(AR['s6e.rules.terms.accepted'], { ...p, total: 11 }, 'ar')).toBe(
      'الإصدار 2: وافق عليه 1 من 11 عضوًا.',
    )
  })

  it('nearby.conflicts.count (board PLR-1) renders every Arabic category', () => {
    const out = [0, 1, 2, 3, 11, 100].map((count) =>
      formatMessage(AR['nearby.conflicts.count'], { count }, 'ar'),
    )
    expect(out).toEqual([
      'لا يوجد تعارض محفوظ.',
      'لا يزال تعارض واحد محفوظًا.',
      'لا يزال تعارضان محفوظان.',
      'لا تزال 3 تعارضات محفوظة.',
      'لا يزال 11 تعارضًا محفوظًا.',
      'لا يزال 100 تعارض محفوظًا.',
    ])
    expect(formatMessage(EN['nearby.conflicts.count'], { count: 1 }, 'en')).toBe(
      '1 conflict is still kept.',
    )
    expect(formatMessage(EN['nearby.conflicts.count'], { count: 3 }, 'en')).toBe(
      '3 conflicts are still kept.',
    )
  })
})

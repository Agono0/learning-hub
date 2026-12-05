import { describe, expect, it } from 'vitest'
import {
  HIDDEN_TITLE_LABEL_KEY,
  PRIVATE_DISPLAY,
  QUICK_EXIT_OFF,
  ROOM_DISPLAY_LEAVE_MS,
  SHARED_COPY_BANNED,
  SHARED_COPY_KEYS,
  SHARED_SURFACES,
  noteFieldRendered,
  notificationBody,
  privacyChecklist,
  quickExit,
  quickExitAffectsSession,
  returnFromQuickExit,
  roomDisplayModel,
  surfaceVisibility,
  titleFor,
} from '../src/focus/shared-display'
import { CATALOGS } from '../src/i18n/index'

const SHARED = { shared: true, hideTitle: false }

describe('shared display (AMB-2200 to 2205)', () => {
  it('private mode shows everything except the journal and names', () => {
    const v = surfaceVisibility(PRIVATE_DISPLAY)
    expect(v['task-title']).toBe('shown')
    expect(v.streak).toBe('shown')
    expect(v.journal).toBe('hidden')
    expect(v['participant-names']).toBe('hidden')
  })

  it('shared mode hides title, plan, note, streak and account name', () => {
    const v = surfaceVisibility(SHARED)
    for (const s of ['task-title', 'plan-block', 'note', 'streak', 'account-name'] as const) {
      expect(v[s]).toBe('hidden')
    }
    expect(noteFieldRendered(SHARED)).toBe(false)
    expect(noteFieldRendered(PRIVATE_DISPLAY)).toBe(true)
  })

  it('hide title works alone and swaps in the neutral label everywhere', () => {
    const p = { shared: false, hideTitle: true }
    expect(surfaceVisibility(p)['plan-block']).toBe('shown')
    for (const place of ['screen', 'window-title', 'tray', 'screen-reader'] as const) {
      expect(titleFor(place, 'Essay', p)).toEqual({ title: null, labelKey: HIDDEN_TITLE_LABEL_KEY })
    }
  })

  it('notifications never carry the title, the lock screen needs the opt in', () => {
    expect(titleFor('notification', 'Essay', PRIVATE_DISPLAY).title).toBeNull()
    expect(titleFor('lock-screen', 'Essay', PRIVATE_DISPLAY).title).toBeNull()
    expect(titleFor('lock-screen', 'Essay', PRIVATE_DISPLAY, { lockScreenOptIn: true }).title).toBe(
      'Essay',
    )
    expect(titleFor('lock-screen', 'Essay', SHARED, { lockScreenOptIn: true }).title).toBeNull()
    expect(notificationBody(SHARED, '10m')).toEqual({ keyId: 'running', time: null })
    expect(notificationBody(PRIVATE_DISPLAY, '10m').time).toBe('10m')
  })

  it('shows the title when visible and nothing when there is no task', () => {
    expect(titleFor('screen', 'Essay', PRIVATE_DISPLAY).title).toBe('Essay')
    expect(titleFor('screen', null, PRIVATE_DISPLAY)).toEqual({ title: null, labelKey: null })
  })

  it('quick exit keeps the session and needs a deliberate return', () => {
    const q = quickExit()
    expect(q.active).toBe(true)
    expect(quickExitAffectsSession()).toBe(false)
    expect(returnFromQuickExit(q, false).active).toBe(true)
    expect(returnFromQuickExit(q, true)).toEqual(QUICK_EXIT_OFF)
  })

  it('room display lists only opted in names and has no ranking', () => {
    const m = roomDisplayModel({
      sessionMinutes: 25,
      sceneName: 'Rain',
      participants: [
        { name: 'A', showMe: true },
        { name: 'B', showMe: false },
      ],
    })
    expect(m.participantCount).toBe(2)
    expect(m.names).toEqual(['A'])
    expect(Object.keys(m).sort()).toEqual([
      'names',
      'participantCount',
      'sceneName',
      'sessionMinutes',
    ])
    expect(ROOM_DISPLAY_LEAVE_MS).toBeLessThanOrEqual(5000)
  })

  it('checklist covers every item and warns on a shown sensitive one', () => {
    const rows = privacyChecklist(PRIVATE_DISPLAY, ['streak', 'journal'])
    expect(rows.map((r) => r.surface)).toEqual([...SHARED_SURFACES])
    expect(rows.find((r) => r.surface === 'streak')?.warning).toBe(true)
    expect(rows.find((r) => r.surface === 'journal')?.warning).toBe(false)
    expect(privacyChecklist(SHARED, ['streak']).some((r) => r.warning)).toBe(false)
  })

  it('copy exists in en and ar and avoids safety and ranking words', () => {
    for (const locale of ['en', 'ar'] as const) {
      for (const k of SHARED_COPY_KEYS) {
        const text = (CATALOGS[locale] as Record<string, string>)[k]
        expect(text, `${locale}:${k}`).toBeTruthy()
        expect(text).not.toMatch(SHARED_COPY_BANNED)
      }
    }
  })
})

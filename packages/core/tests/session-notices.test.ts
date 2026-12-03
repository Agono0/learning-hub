/**
 * Notifications and do not disturb (spec 08 file 34, AMB-3200 to AMB-3206).
 */
import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  DEFAULT_NOTICE_SETTINGS,
  DND_OFF,
  NOTICE_COPY_BANNED,
  NOTICE_COPY_KEYS,
  NOTICE_KINDS,
  NO_QUIET_WINDOW,
  PROHIBITED_NOTICE_KINDS,
  breakNoticeDecision,
  dndStatementKey,
  dndSuppresses,
  inNoticeQuietWindow,
  noticeTiming,
  sessionEndAwayNotice,
  setNoticeEnabled,
  syncFailureNoticeDue,
  type NoticeKind,
  type SessionEndFacts,
} from '../src/focus/session-notices'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

describe('the catalogue (AMB-3201, AMB-3204)', () => {
  it('has exactly four kinds', () => {
    expect([...NOTICE_KINDS]).toEqual(['break-reminder', 'session-end', 'sync-failure', 'security'])
    expect(Object.keys(DEFAULT_NOTICE_SETTINGS).sort()).toEqual([...NOTICE_KINDS].sort())
  })
  it('lists what the app never sends and none of it is a kind', () => {
    for (const p of PROHIBITED_NOTICE_KINDS)
      expect((NOTICE_KINDS as readonly string[]).includes(p)).toBe(false)
    expect(PROHIBITED_NOTICE_KINDS).toContain('streak')
    expect(PROHIBITED_NOTICE_KINDS).toContain('note-or-journal')
    expect(PROHIBITED_NOTICE_KINDS).toContain('other-person-activity')
  })
  it('each kind switches off except security', () => {
    let s = DEFAULT_NOTICE_SETTINGS
    for (const k of NOTICE_KINDS) s = setNoticeEnabled(s, k, false)
    expect(s).toEqual({
      'break-reminder': false,
      'session-end': false,
      'sync-failure': false,
      security: true,
    })
  })
  it('a sync failure notice is due once per day', () => {
    expect(syncFailureNoticeDue(null, '2026-11-29')).toBe(true)
    expect(syncFailureNoticeDue('2026-11-29', '2026-11-29')).toBe(false)
    expect(syncFailureNoticeDue('2026-11-28', '2026-11-29')).toBe(true)
  })
  it('registers the switches with the right defaults and scopes', () => {
    for (const id of ['notice.break-reminder', 'notice.session-end']) {
      expect(SETTINGS_REGISTRY.get(id)!.default).toBe(true)
    }
    // Dropped from the registry until something reads them (SET-006 follow-up):
    // a switch nothing consults is a control that does nothing.
    expect(SETTINGS_REGISTRY.get('notice.sync-failure')).toBeUndefined()
    expect(SETTINGS_REGISTRY.get('focus.shared.lock-screen-title')).toBeUndefined()
    expect(SETTINGS_REGISTRY.get('notice.quiet-enabled')!.default).toBe(false)
    for (const id of ['notice.quiet-enabled', 'notice.quiet-start', 'notice.quiet-end']) {
      expect(SETTINGS_REGISTRY.get(id)!.scope).toBe('device')
    }
    expect(SETTINGS_REGISTRY.get('notice.security')).toBeUndefined()
  })
})

describe('do not disturb (AMB-3200)', () => {
  it('is off by default and quiets nothing', () => {
    expect(DND_OFF.on).toBe(false)
    expect(dndSuppresses(DND_OFF, 'banner')).toBe(false)
    expect(dndSuppresses(DND_OFF, 'chime')).toBe(false)
  })
  it('quiets banners and chimes, keeps break reminders unless also chosen', () => {
    const on = { on: true, quietBreakReminders: false }
    expect(dndSuppresses(on, 'banner')).toBe(true)
    expect(dndSuppresses(on, 'chime')).toBe(true)
    expect(dndSuppresses(on, 'break-reminder')).toBe(false)
    expect(dndSuppresses({ on: true, quietBreakReminders: true }, 'break-reminder')).toBe(true)
  })
  it('never quiets an error the user must act on', () => {
    expect(dndSuppresses({ on: true, quietBreakReminders: true }, 'action-error')).toBe(false)
  })
  it('states exactly what is quieted in one line', () => {
    expect(dndStatementKey(DND_OFF)).toBe('focus.dnd.off')
    expect(dndStatementKey({ on: true, quietBreakReminders: false })).toBe('focus.dnd.on')
    expect(dndStatementKey({ on: true, quietBreakReminders: true })).toBe('focus.dnd.onAll')
  })
})

describe('a session that ended while away (AMB-3202)', () => {
  const away: SessionEndFacts = {
    viewVisibleAtEnd: false,
    endedByUser: false,
    discarded: false,
    alreadyShown: false,
    sharedDevice: false,
    focusedMinutes: 24.6,
  }
  it('shows one notice with the length', () => {
    expect(sessionEndAwayNotice(away)).toEqual({ minutes: 25 })
  })
  it('shows none when visible, ended by the user, discarded or already shown', () => {
    for (const patch of [
      { viewVisibleAtEnd: true },
      { endedByUser: true },
      { discarded: true },
      { alreadyShown: true },
    ]) {
      expect(sessionEndAwayNotice({ ...away, ...patch })).toBeNull()
    }
  })
  it('carries no length on a shared device', () => {
    expect(sessionEndAwayNotice({ ...away, sharedDevice: true })).toEqual({ minutes: null })
  })
})

describe('during a break (AMB-3203)', () => {
  const ctx = (kind: NoticeKind, over = {}) => ({
    kind,
    inBreak: true,
    inRoom: false,
    sharedDisplay: false,
    settings: DEFAULT_NOTICE_SETTINGS,
    ...over,
  })
  it('allows only the break reminder, when on', () => {
    expect(breakNoticeDecision(ctx('break-reminder')).show).toBe(true)
    expect(
      breakNoticeDecision(
        ctx('break-reminder', {
          settings: { ...DEFAULT_NOTICE_SETTINGS, 'break-reminder': false },
        }),
      ),
    ).toEqual({ show: false, reason: 'switched-off' })
  })
  it('makes the session end notice wait, and shows no other kind', () => {
    expect(breakNoticeDecision(ctx('session-end'))).toEqual({
      show: false,
      reason: 'waits-for-break-end',
    })
    expect(breakNoticeDecision(ctx('sync-failure'))).toEqual({ show: false, reason: 'other-kind' })
  })
  it('shows nothing in a room and no sound on a shared display', () => {
    expect(breakNoticeDecision(ctx('break-reminder', { inRoom: true }))).toEqual({
      show: false,
      reason: 'room',
    })
    expect(breakNoticeDecision(ctx('break-reminder', { sharedDisplay: true }))).toEqual({
      show: true,
      how: 'scene-change',
    })
  })
})

describe('quiet hours (AMB-3205)', () => {
  const win = { enabled: true, startMin: 22 * 60, endMin: 7 * 60 }
  it('is off by default', () => {
    expect(NO_QUIET_WINDOW.enabled).toBe(false)
    expect(inNoticeQuietWindow(NO_QUIET_WINDOW, 23 * 60)).toBe(false)
  })
  it('covers a window that wraps midnight and one that does not', () => {
    expect(inNoticeQuietWindow(win, 23 * 60)).toBe(true)
    expect(inNoticeQuietWindow(win, 3 * 60)).toBe(true)
    expect(inNoticeQuietWindow(win, 7 * 60)).toBe(false)
    expect(inNoticeQuietWindow(win, 12 * 60)).toBe(false)
    const day = { enabled: true, startMin: 13 * 60, endMin: 15 * 60 }
    expect(inNoticeQuietWindow(day, 14 * 60)).toBe(true)
    expect(inNoticeQuietWindow(day, 15 * 60)).toBe(false)
  })
  it('holds a notice inside the window, drops it when no longer relevant', () => {
    const base = { window: win, minuteOfDay: 23 * 60, stillRelevant: true }
    expect(noticeTiming({ ...base, kind: 'session-end' })).toEqual({ action: 'hold' })
    expect(noticeTiming({ ...base, kind: 'session-end', stillRelevant: false })).toEqual({
      action: 'drop',
    })
    expect(noticeTiming({ ...base, kind: 'session-end', minuteOfDay: 12 * 60 })).toEqual({
      action: 'show-now',
    })
  })
  it('security ignores quiet hours', () => {
    expect(
      noticeTiming({ kind: 'security', window: win, minuteOfDay: 23 * 60, stillRelevant: true }),
    ).toEqual({ action: 'show-now' })
  })
})

describe('copy and device API (AMB-3206)', () => {
  const cats = { en: en as Record<string, string>, ar: ar as Record<string, string> }
  it('has every key in both languages without banned wording', () => {
    for (const cat of Object.values(cats)) {
      for (const key of NOTICE_COPY_KEYS) {
        expect(cat[key], key).toBeTruthy()
        expect(cat[key], key).not.toMatch(NOTICE_COPY_BANNED)
      }
      const settingKeys = Object.keys(cat).filter((k) => k.startsWith('settings.notice.'))
      expect(settingKeys.length).toBe(12)
      for (const k of settingKeys) expect(cat[k], k).not.toMatch(NOTICE_COPY_BANNED)
    }
  })
  it('says the app quiets itself only and the device decides the rest', () => {
    expect(cats.en['focus.dnd.help']).toMatch(/app only/)
    expect(cats.en['focus.dnd.help']).toMatch(/device settings/)
  })
  it('no focus code calls a device notification API or asks for permission', () => {
    const root = join(__dirname, '..', '..', '..', 'apps', 'web', 'src')
    const files = [
      ...readdirSync(join(root, 'components', 'focus')).map((f) =>
        join(root, 'components', 'focus', f),
      ),
      ...readdirSync(join(root, 'lib'))
        .filter((f) => /^(session|focus-session|audio)/.test(f))
        .map((f) => join(root, 'lib', f)),
    ].filter((f) => /\.(ts|tsx)$/.test(f))
    expect(files.length).toBeGreaterThan(3)
    for (const f of files) {
      const text = readFileSync(f, 'utf8')
      expect(text, f).not.toMatch(
        /new Notification\(|Notification\.requestPermission|serviceWorker\.showNotification/,
      )
    }
  })
})

import { describe, expect, it } from 'vitest'
import {
  ANDROID_FONT_SCALE_MAX,
  ANNOUNCEMENT_RATE_LIMIT_MS,
  AUDIT_TOP_FLOWS,
  CHART_NON_COLOR_CHANNELS,
  FOCUS_INDICATOR_MIN_PX,
  SCREEN_READERS,
  WEB_TEXT_ZOOM_PERCENT,
  announcementAllowed,
  announcementPriority,
  ariaStrategy,
  contentChangeAnnounces,
  focusAfterDeletion,
  forcedColorsUseSystemColors,
  gestureConflictWinner,
  infoByAnimationAlone,
  keyboardTrapsAllowed,
  lockScreenAccessible,
  maxScaleLayoutMode,
  newContentStealsFocus,
  protectionConflictWinner,
  reducedMotionFallback,
  shortcutOverridesReaderKeys,
  syncAnnouncement,
} from '../src/platform-accessibility'

describe('coverage and audit', () => {
  it('names one reader per platform and audits the top flows (PLAT-484..489, PLAT-495)', () => {
    expect(SCREEN_READERS).toHaveLength(6)
    expect(SCREEN_READERS).toContain('talkback')
    expect(AUDIT_TOP_FLOWS).toBe(20)
    expect(FOCUS_INDICATOR_MIN_PX).toBe(2)
    expect(ariaStrategy()).toBe('semantic-html-first')
  })
})

describe('announcements', () => {
  it('defaults to polite and deduplicates repeats (PLAT-763)', () => {
    expect(announcementPriority(false)).toBe('polite')
    expect(announcementPriority(true)).toBe('assertive')
    expect(announcementAllowed('Sync complete', 'Sync complete')).toBe(false)
    expect(announcementAllowed('Sync failed', 'Sync complete')).toBe(true)
    expect(ANNOUNCEMENT_RATE_LIMIT_MS).toBe(2000)
  })

  it('announces sync transitions only, never decorative changes (PLAT-494, PLAT-914)', () => {
    expect(syncAnnouncement('started')).toBe('started')
    expect(contentChangeAnnounces('meaningful')).toBe(true)
    expect(contentChangeAnnounces('decorative')).toBe(false)
    expect(contentChangeAnnounces('duplicate')).toBe(false)
  })
})

describe('focus and motion', () => {
  it('moves deleted-element focus to a landmark and never steals focus (PLAT-762, PLAT-915)', () => {
    expect(focusAfterDeletion()).toBe('nearest-landmark')
    expect(newContentStealsFocus()).toBe(false)
  })

  it('simplifies essential motion to fades and never conveys info by animation (PLAT-490)', () => {
    expect(reducedMotionFallback(true)).toBe('fade')
    expect(reducedMotionFallback(false)).toBe('none')
    expect(infoByAnimationAlone()).toBe(false)
  })
})

describe('contrast, scaling and conflicts', () => {
  it('uses system colors in forced-colors and keeps non-color chart channels (PLAT-765)', () => {
    expect(forcedColorsUseSystemColors()).toBe(true)
    expect(CHART_NON_COLOR_CHANNELS).toEqual(['pattern', 'label'])
  })

  it('scrolls at maximum text scale (PLAT-766, PLAT-492)', () => {
    expect(maxScaleLayoutMode()).toBe('scroll')
    expect(ANDROID_FONT_SCALE_MAX).toBe(1.3)
    expect(WEB_TEXT_ZOOM_PERCENT).toBe(200)
  })

  it('resolves conflicts in favor of readers and access (PLAT-768, PLAT-918)', () => {
    expect(gestureConflictWinner()).toBe('screen-reader')
    expect(protectionConflictWinner()).toBe('access')
    expect(lockScreenAccessible()).toBe(true)
    expect(keyboardTrapsAllowed()).toBe(false)
    expect(shortcutOverridesReaderKeys()).toBe(false)
  })
})

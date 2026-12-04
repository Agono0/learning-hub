/**
 * The capture settings home, its per-surface defaults and audio retention (spec 17.07 CST-001,
 * CST-004, 17.05 VOX-003; CAP-30, CAP-31, CAP-32).
 *
 * The row model is the point of the first block: a row's label is a catalog key and never the key it
 * is stored under, which is what the screen printed for a whole section. The rest is the rules the
 * modules hold, and the catalog check at the end proves this lane's two locales say the same keys and
 * never take a key another lane already owns.
 */
import { describe, expect, it } from 'vitest'
import {
  CAPTURE_SETTINGS_HREF,
  applyWhen,
  permissionNote,
  reachableFrom,
  resetPlan,
  row,
  rowLabelKey,
  withPermission,
} from '../src/capture/settings-home'
import {
  CAPTURE_MODES,
  CAPTURE_SURFACES,
  defaultAvailability,
  defaultFor,
  emptyDefaults,
  failureNotice,
  modeLabelKey,
  previewAllowed,
  readDefaults,
  savedItemsUnchanged,
  setPreview,
  setSurfaceMode,
  surfaceLabelKey,
} from '../src/capture/surface-defaults'
import {
  RETENTION_CHOICES,
  audioUsage,
  deleteAudio,
  monthlySummary,
  parseRetention,
  retentionDue,
  retentionLabelKey,
  retentionPass,
  trashCountsTowardStorage,
} from '../src/capture/audio-retention'
import { en as mergedEn } from '../src/i18n/catalogs/en'
import { ar as mergedAr } from '../src/i18n/catalogs/ar'
import { en as laneEn } from '../src/i18n/catalogs/lanes/cap-settings'
import { ar as laneAr } from '../src/i18n/catalogs/lanes/cap-settings.ar'

describe('a settings row carries its label, never its key', () => {
  it('derives the catalog key for a row label', () => {
    expect(rowLabelKey('destinations')).toBe('capture.settings.row.destinations.label')
    const entry = row(
      'destinations',
      '3 remembered, 1 pinned',
      'capture.settings.consequence.destinations',
    )
    expect(entry.labelKey).toBe('capture.settings.row.destinations.label')
    expect(entry.labelKey).not.toBe(entry.key)
  })

  it('marks a row whose permission is missing and says where to fix it', () => {
    const denied = withPermission(row('audio', '0 B', 'consequence'), 'microphone', false)
    expect(permissionNote(denied)).toBe('capture.settings.needs.microphone')
    const granted = withPermission(row('audio', '0 B', 'consequence'), 'microphone', true)
    expect(permissionNote(granted)).toBeNull()
    expect(permissionNote(row('audio', '0 B', 'consequence'))).toBeNull()
  })

  it('keeps a change for the next capture and never one in flight', () => {
    expect(applyWhen(200, 100)).toBe('next-capture')
    expect(applyWhen(100, 200)).toBe('blocked')
  })

  it('scopes a reset to the section and lists what changes first', () => {
    const plan = resetPlan({ pinned: 'true', label: 'Mine' }, { pinned: 'false', label: 'Mine' })
    expect(plan.scopedTo).toBe('section')
    expect(plan.changes).toEqual([{ key: 'pinned', from: 'true', to: 'false' }])
  })

  it('is one click from the popup and in app settings', () => {
    const fromPopup = reachableFrom('popup')
    expect(fromPopup.popupClicks).toBe(1)
    expect(fromPopup.appSettings).toBe(true)
    expect(fromPopup.href).toBe(CAPTURE_SETTINGS_HREF)
    expect(reachableFrom('app-settings').from).toBe('app-settings')
  })
})

describe('a default per surface', () => {
  it('keeps each surface its own default', () => {
    const defaults = setSurfaceMode(emptyDefaults(), 'share', 'bookmark')
    expect(defaultFor(defaults, 'share').mode).toBe('bookmark')
    expect(defaultFor(defaults, 'extension').mode).toBe('article')
  })

  it('allows the preview off only for the two lossy modes', () => {
    expect(previewAllowed('bookmark')).toBe(true)
    expect(previewAllowed('simplified')).toBe(true)
    expect(previewAllowed('article')).toBe(false)
    expect(previewAllowed('screenshot')).toBe(false)
  })

  it('refuses the preview off for a mode that keeps the page, and changes nothing', () => {
    const defaults = emptyDefaults()
    const refused = setPreview(defaults, 'share', false)
    expect(refused.refused).toBe(true)
    expect(refused.reason).toBe('capture.settings.previewNeedsLossyMode')
    expect(refused.defaults).toBe(defaults)
    const lossy = setSurfaceMode(defaults, 'share', 'simplified')
    expect(setPreview(lossy, 'share', false).defaults.share).toEqual({
      mode: 'simplified',
      preview: false,
    })
  })

  it('falls back on a stored value this build does not know', () => {
    const read = readDefaults({
      share: { mode: 'hologram', preview: false },
      drop: { mode: 'article', preview: false },
    })
    expect(read.share).toEqual({ mode: 'article', preview: true })
    expect(read.drop).toEqual({ mode: 'article', preview: true })
    expect(readDefaults(null)).toEqual(emptyDefaults())
  })

  it('marks a screenshot default unavailable without the screen permission', () => {
    expect(defaultAvailability('screenshot', {}).available).toBe(false)
    expect(defaultAvailability('screenshot', {}).reason).toBe('capture.settings.needs.screen')
    expect(defaultAvailability('screenshot', { screen: true }).available).toBe(true)
    expect(defaultAvailability('article', {}).available).toBe(true)
  })

  it('still says so when extraction fails with the preview off', () => {
    expect(failureNotice(true).template).toBe('capture.settings.previewFailed')
    expect(failureNotice(false).template).toBe('capture.settings.previewOffFailed')
    expect(savedItemsUnchanged().changed).toBe(false)
  })

  it('names every surface and mode in the catalog', () => {
    for (const surface of CAPTURE_SURFACES)
      expect(surfaceLabelKey(surface)).toMatch(/^capture\.settings\.surface\./)
    for (const mode of CAPTURE_MODES) expect(modeLabelKey(mode)).toBe(`capture.clip.mode.${mode}`)
  })
})

describe('audio retention', () => {
  const DAY = 24 * 60 * 60 * 1000
  const note = { id: 'n1', recordedAt: 0, byteSize: 4096, transcript: 'a transcript' }

  it('is off until a day count is chosen', () => {
    expect(parseRetention('off')).toBeNull()
    expect(parseRetention(null)).toBeNull()
    expect(parseRetention(999)).toBeNull()
    expect(parseRetention('90')).toBe(90)
    expect(retentionDue(0, null, 100 * DAY).due).toBe(false)
    expect(retentionLabelKey(null)).toBe('capture.settings.audio.retention.off')
    expect(retentionLabelKey(30)).toBe('capture.settings.audio.retention.30')
    for (const days of RETENTION_CHOICES) expect(retentionDue(0, days, days * DAY).due).toBe(true)
  })

  it('deletes the audio of a note past its day count and keeps the transcript', () => {
    const pass = retentionPass([note], 30, 100 * DAY)
    expect(pass.due).toEqual([{ id: 'n1', byteSize: 4096 }])
    expect(pass.summary).toEqual({
      count: 1,
      bytes: 4096,
      template: 'capture.audio.retentionSummary',
    })
    const deleted = deleteAudio(note)
    expect(deleted.transcript).toBe('a transcript')
    expect(deleted.transcriptOnly).toBe(true)
    expect(retentionPass([note], 365, 100 * DAY).due).toEqual([])
  })

  it('counts the total and keeps the trash in it until the trash is emptied', () => {
    expect(audioUsage([note, { id: 'n2', byteSize: 10 }]).totalBytes).toBe(4106)
    expect(monthlySummary([{ id: 'n1', byteSize: 5 }]).bytes).toBe(5)
    expect(trashCountsTowardStorage(false)).toBe(true)
    expect(trashCountsTowardStorage(true)).toBe(false)
  })
})

describe('the cap-settings lane', () => {
  it('has the same keys in both locales', () => {
    expect(Object.keys(laneAr).sort()).toEqual(Object.keys(laneEn).sort())
  })

  it('takes no key the merged catalog already owns', () => {
    // The lane is registered, so the merged catalogs hold its keys. What must not happen is another lane
    // owning the same key with different words: every key must still resolve to this lane's text.
    const en = mergedEn as Record<string, string>
    const ar = mergedAr as Record<string, string>
    expect(Object.keys(laneEn).filter((key) => en[key] !== laneEn[key])).toEqual([])
    expect(Object.keys(laneAr).filter((key) => ar[key] !== laneAr[key])).toEqual([])
  })

  it('names every row the panel renders', () => {
    for (const key of [
      'destinations',
      'storage',
      'diagnostics',
      'notifications',
      'extension',
      'audio',
      'transfer',
      'defaults',
      'scan-language',
      'scan-handwriting',
      'scan-keep-image',
      'scan-pack-ar',
      'scan-pack-en',
    ]) {
      expect(laneEn[rowLabelKey(key)], key).toBeTypeOf('string')
      expect(laneAr[rowLabelKey(key)], key).toBeTypeOf('string')
    }
  })
})

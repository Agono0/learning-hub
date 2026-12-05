/** Focus soundscape rules (spec 08 ambient focus). Pure logic, no browser. */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SCENE_VOLUME,
  MAX_ROW_NAMES,
  SILENT_SCENE_ID,
  buildSceneRow,
  dayTotalSeconds,
  elapsedSeconds,
  heldRemainingSeconds,
  isArabic,
  missingSceneLine,
  neverPlayedIds,
  offersForHour,
  removeScene,
  resolveRowPress,
  sceneSwitchAction,
  sceneVolume,
  soloPlaybackLevels,
} from '../src/focus-soundscape'

const scenes = [
  { id: 'rain', name: 'Rain' },
  { id: 'cafe', name: 'Café' },
  { id: 'forest', name: 'Forest' },
]

describe('scene row (AMB-10300, AMB-10303)', () => {
  it('keeps the given order and never sorts it (AMB-10303 rule 6)', () => {
    const row = buildSceneRow(scenes, 'forest')
    expect(row.items.map((i) => i.id)).toEqual(['rain', 'cafe', 'forest'])
  })

  it('marks only the chosen scene and scrolls to it when the row opens (AMB-10303 rule 7)', () => {
    const row = buildSceneRow(scenes, 'cafe')
    expect(row.items.filter((i) => i.chosen).map((i) => i.id)).toEqual(['cafe'])
    expect(row.scrollToIndex).toBe(1)
  })

  it('falls back to the first scene when nothing is chosen', () => {
    expect(buildSceneRow(scenes, null).scrollToIndex).toBe(0)
  })

  it('does not scroll for a row that fits, and scrolls past the eighth name (AMB-10300 rule 4)', () => {
    expect(buildSceneRow(scenes, null).scrollable).toBe(false)
    const many = Array.from({ length: MAX_ROW_NAMES + 1 }, (_, n) => ({ id: `s${n}`, name: `S${n}` }))
    expect(buildSceneRow(many, null).scrollable).toBe(true)
    const eight = many.slice(0, MAX_ROW_NAMES)
    expect(buildSceneRow(eight, null).scrollable).toBe(false)
  })

  it('keeps a missing scene in the row with its mark (AMB-10601 rules 1, 3)', () => {
    const row = buildSceneRow(scenes, 'rain', ['cafe'])
    expect(row.items).toHaveLength(3)
    expect(row.items.find((i) => i.id === 'cafe')?.missing).toBe(true)
    expect(row.items.find((i) => i.id === 'rain')?.missing).toBe(false)
  })
})

describe('row press (AMB-10301 rule 4, AMB-10601 rule 2)', () => {
  const row = buildSceneRow(scenes, 'rain', ['cafe'])

  it('chooses a scene on a press', () => {
    expect(resolveRowPress(row.items, 2)).toEqual({ kind: 'choose', id: 'forest' })
  })

  it('a press on a missing scene chooses nothing and says so', () => {
    expect(resolveRowPress(row.items, 1)).toEqual({ kind: 'missing', id: 'cafe' })
  })

  it('a press between two names, or off the row, chooses nothing', () => {
    expect(resolveRowPress(row.items, null)).toEqual({ kind: 'nothing' })
    expect(resolveRowPress(row.items, 3)).toEqual({ kind: 'nothing' })
    expect(resolveRowPress(row.items, -1)).toEqual({ kind: 'nothing' })
    expect(resolveRowPress(row.items, 1.5)).toEqual({ kind: 'nothing' })
  })
})

describe('missing sound line (AMB-10600 rule 1)', () => {
  it('names the scene in English and in Arabic', () => {
    expect(missingSceneLine('Rain', 'en')).toContain('Rain')
    expect(missingSceneLine('Rain', 'ar-EG')).toContain('Rain')
    expect(missingSceneLine('Rain', 'ar-EG')).not.toBe(missingSceneLine('Rain', 'en'))
  })

  it('detects Arabic from the locale tag only', () => {
    expect(isArabic('ar')).toBe(true)
    expect(isArabic('AR-sa')).toBe(true)
    expect(isArabic('en')).toBe(false)
    expect(isArabic(null)).toBe(false)
  })
})

describe('switching scenes (AMB-10301 rule 2, AMB-11602)', () => {
  it('never restarts the session on a switch', () => {
    expect(sceneSwitchAction('forest', true).restartSession).toBe(false)
    expect(sceneSwitchAction('forest', false).restartSession).toBe(false)
  })

  it('picking the silent scene mid-session stops the sound at once', () => {
    expect(sceneSwitchAction(SILENT_SCENE_ID, true).stopSoundNow).toBe(true)
    expect(sceneSwitchAction(SILENT_SCENE_ID, false).stopSoundNow).toBe(false)
    expect(sceneSwitchAction('rain', true).stopSoundNow).toBe(false)
  })
})

describe('solo (AMB-25000, AMB-25002, AMB-25004)', () => {
  const stored = { drums: 0.8, pads: 0.4, birds: 0.6 }

  it('plays the solo layer at its own level and the rest at zero', () => {
    expect(soloPlaybackLevels(stored, 'pads')).toEqual({ drums: 0, pads: 0.4, birds: 0 })
  })

  it('never changes the stored levels', () => {
    soloPlaybackLevels(stored, 'pads')
    expect(stored).toEqual({ drums: 0.8, pads: 0.4, birds: 0.6 })
  })

  it('ending the solo returns every layer at the levels stored before it', () => {
    expect(soloPlaybackLevels(stored, null)).toEqual(stored)
  })

  it('an unknown layer applies no solo', () => {
    expect(soloPlaybackLevels(stored, 'nope')).toEqual(stored)
  })
})

describe('scene volume (AMB-25900, AMB-25901, AMB-25904)', () => {
  it('uses the saved level and the default when none is saved', () => {
    expect(sceneVolume({ rain: 0.35 }, 'rain')).toBe(0.35)
    expect(sceneVolume({}, 'rain')).toBe(DEFAULT_SCENE_VOLUME)
  })

  it('keeps a saved zero as zero and never treats it as missing', () => {
    expect(sceneVolume({ rain: 0 }, 'rain')).toBe(0)
  })

  it('keeps every value between zero and one, and ignores values that are not numbers', () => {
    expect(sceneVolume({ rain: 3 }, 'rain')).toBe(1)
    expect(sceneVolume({ rain: -2 }, 'rain')).toBe(0)
    expect(sceneVolume({ rain: Number.NaN }, 'rain')).toBe(DEFAULT_SCENE_VOLUME)
  })
})

describe('clock-safe seconds (AMB-5300, AMB-5303)', () => {
  it('measures whole elapsed seconds and never goes negative', () => {
    expect(elapsedSeconds(1_000, 61_999)).toBe(60)
    expect(elapsedSeconds(5_000, 1_000)).toBe(0)
  })

  it('a countdown figure never steps back when the clock jumps back', () => {
    expect(heldRemainingSeconds(null, 1500)).toBe(1500)
    expect(heldRemainingSeconds(1500, 1490)).toBe(1490)
    expect(heldRemainingSeconds(1490, 1800)).toBe(1490)
  })
})

describe('a day in real seconds (AMB-5301)', () => {
  const hour = 60 * 60 * 1000

  it('counts only the time inside a 23-hour day window', () => {
    const dayStart = 0
    const dayEnd = 23 * hour
    const spans = [{ startMs: 22 * hour, endMs: 24 * hour }]
    expect(dayTotalSeconds(spans, dayStart, dayEnd)).toBe(3600)
  })

  it('counts a full 25-hour day without losing or adding an hour', () => {
    const spans = [{ startMs: 0, endMs: 25 * hour }]
    expect(dayTotalSeconds(spans, 0, 25 * hour)).toBe(25 * 3600)
  })

  it('ignores spans outside the window', () => {
    expect(dayTotalSeconds([{ startMs: 30 * hour, endMs: 31 * hour }], 0, 24 * hour)).toBe(0)
  })
})

describe('removing a scene (AMB-5800, AMB-5804)', () => {
  it('never ends the session, and stops the sound only for the scene playing', () => {
    const list = [{ id: 'rain' }, { id: 'cafe' }]
    const playing = removeScene(list, 'rain', 'rain')
    expect(playing.scenes).toEqual([{ id: 'cafe' }])
    expect(playing.sessionEnded).toBe(false)
    expect(playing.soundStopped).toBe(true)

    const other = removeScene(list, 'cafe', 'rain')
    expect(other.soundStopped).toBe(false)
    expect(other.sessionEnded).toBe(false)
  })
})

describe('hour offers (AMB-27300, AMB-27301, AMB-27302)', () => {
  const ties = [
    { sceneId: 'rain', hour: 9 },
    { sceneId: 'cafe', hour: 9 },
    { sceneId: 'forest', hour: 14 },
  ]

  it('offers every scene tied to the hour and picks none', () => {
    expect(offersForHour(ties, 9)).toEqual(['rain', 'cafe'])
  })

  it('offers nothing for an hour with no tie, and never catches up an hour that passed', () => {
    expect(offersForHour(ties, 10)).toEqual([])
  })

  it('rejects an hour that is not a real hour of the day', () => {
    expect(offersForHour(ties, 24)).toEqual([])
    expect(offersForHour(ties, 9.5)).toEqual([])
  })
})

describe('never played (AMB-27800)', () => {
  it('lists the scenes with no plays', () => {
    expect(
      neverPlayedIds([
        { id: 'rain', playCount: 0 },
        { id: 'cafe', playCount: 3 },
      ]),
    ).toEqual(['rain'])
  })
})

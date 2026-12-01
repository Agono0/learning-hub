/**
 * Collaborator colors and names (spec 09 COL-1110 to COL-1115): the palette, the name cap and
 * filter, the avatar fallback, picking a color, contrast in both themes, and how a change travels.
 */
import { describe, expect, it } from 'vitest'
import {
  AVATAR_TOO_LARGE,
  DARK_PAGE,
  FORMER_MEMBER,
  LIGHT_PAGE,
  MARK_CONTRAST_RATIO,
  MAX_AVATAR_BYTES,
  MAX_DISPLAY_NAME,
  NAME_PROPAGATION_MS,
  PALETTE,
  PALETTE_SIZE,
  SELECTION_OPACITY,
  YOUNG_COLOR_LIMIT,
  assignColors,
  avatarFallback,
  avatarProblem,
  availableColors,
  colorForIndex,
  colorIndexFor,
  colorIsOnlySignal,
  collaboratorMark,
  contrastRatio,
  croppedToCircle,
  displayNameOrDefault,
  displayNameProblem,
  highContrastUsesOutlines,
  keepsOldNames,
  markColor,
  namesNeedNotBeUnique,
  paletteContrastReport,
  pickProblem,
  presenceLabel,
  resetToAuto,
  resolvePresenceRow,
} from '../src/presence/index'

const now = 1_700_000_000_000

describe('the palette', () => {
  it('holds twelve colors', () => {
    expect(PALETTE_SIZE).toBe(12)
    expect(PALETTE).toHaveLength(12)
    expect(new Set(PALETTE.map((color) => color.name)).size).toBe(12)
  })

  it('reaches 3 to 1 against the page in both themes, for every color', () => {
    const report = paletteContrastReport()
    expect(report).toHaveLength(12)
    for (const entry of report) {
      expect(entry.lightRatio).toBeGreaterThanOrEqual(MARK_CONTRAST_RATIO)
      expect(entry.darkRatio).toBeGreaterThanOrEqual(MARK_CONTRAST_RATIO)
    }
    expect(contrastRatio(LIGHT_PAGE, LIGHT_PAGE)).toBe(1)
    expect(contrastRatio(DARK_PAGE, LIGHT_PAGE)).toBeGreaterThan(15)
    expect(markColor(0, 'dark')).toBe(PALETTE[0].dark)
    expect(markColor(0, 'light')).toBe(PALETTE[0].light)
  })

  it('gives the first twelve members different colors, and repeats after that', () => {
    const members = Array.from({ length: 14 }, (_, i) => ({
      memberId: `m${i}`,
      joinedAtMs: now + i,
    }))
    const assigned = assignColors(members)
    const firstTwelve = assigned.slice(0, 12).map((entry) => entry.index)
    expect(new Set(firstTwelve).size).toBe(12)
    expect(assigned[12].index).toBe(0)
    expect(assigned[13].index).toBe(1)
    expect(colorForIndex(13).index).toBe(1)
  })

  it('keeps a stored color across sessions, and falls back to the join order', () => {
    expect(colorIndexFor({ storedIndex: 4, position: 0 })).toBe(4)
    expect(colorIndexFor({ storedIndex: null, position: 13 })).toBe(1)
    expect(colorIndexFor({ storedIndex: 99, position: 3 })).toBe(3)
  })

  it('never shows color alone: the mark carries the name', () => {
    const mark = collaboratorMark({ memberId: 'ann', name: 'Ann', index: 2 })
    expect(mark.name).toBe('Ann')
    expect(mark.label).toContain('Ann')
    expect(mark.color.index).toBe(2)
    expect(colorIsOnlySignal()).toBe(false)
  })
})

describe('a display name', () => {
  it('holds to forty characters and passes the safety filter', () => {
    expect(MAX_DISPLAY_NAME).toBe(40)
    expect(displayNameProblem('Ann')).toBeNull()
    expect(displayNameProblem('   ')).toBe('name.length')
    expect(displayNameProblem('a'.repeat(MAX_DISPLAY_NAME + 1))).toBe('name.length')
    expect(displayNameProblem('a'.repeat(MAX_DISPLAY_NAME))).toBeNull()
    expect(displayNameProblem('the spam king')).toBe('name.unsafe')
    expect(displayNameProblem('احتيال')).toBe('name.unsafe')
  })

  it('defaults to the account name, and lets two members share a name', () => {
    expect(displayNameOrDefault({ displayName: null, accountName: 'Ag Lok' })).toBe('Ag Lok')
    expect(displayNameOrDefault({ displayName: '  ', accountName: 'Ag Lok' })).toBe('Ag Lok')
    expect(displayNameOrDefault({ displayName: 'Ago', accountName: 'Ag Lok' })).toBe('Ago')
    expect(namesNeedNotBeUnique()).toBe(true)
    expect(NAME_PROPAGATION_MS).toBe(5_000)
  })
})

describe('an avatar', () => {
  it('falls back to the first letter, in logical order', () => {
    expect(avatarFallback('Ann')).toEqual({ kind: 'letter', letter: 'A' })
    expect(avatarFallback('  adam')).toEqual({ kind: 'letter', letter: 'A' })
    expect(avatarFallback('أحمد')).toEqual({ kind: 'letter', letter: 'أ' })
    expect(avatarFallback('7amza')).toEqual({ kind: 'letter', letter: '7' })
  })

  it('skips a leading symbol and shows a person shape for an emoji', () => {
    expect(avatarFallback('* Ann')).toEqual({ kind: 'letter', letter: 'A' })
    expect(avatarFallback('🌿 Green')).toEqual({ kind: 'person' })
    expect(avatarFallback('***')).toEqual({ kind: 'person' })
  })

  it('refuses a picture over one megabyte and crops the rest to a circle', () => {
    expect(MAX_AVATAR_BYTES).toBe(1024 * 1024)
    expect(avatarProblem({ bytes: MAX_AVATAR_BYTES })).toBeNull()
    expect(avatarProblem({ bytes: MAX_AVATAR_BYTES + 1 })).toEqual({
      code: AVATAR_TOO_LARGE,
      limit: 'bytes',
    })
    expect(croppedToCircle()).toBe(true)
  })
})

describe('picking a color', () => {
  it('refuses a taken color and shows it as taken', () => {
    expect(pickProblem({ index: 3, taken: [], young: false })).toBeNull()
    expect(pickProblem({ index: 3, taken: [3], young: false })).toBe('color.taken')
    expect(pickProblem({ index: 12, taken: [], young: false })).toBe('color.index')
    const shown = availableColors({ taken: [1], young: false })
    expect(shown.find((color) => color.index === 1)?.taken).toBe(true)
  })

  it('limits a young member to the first six colors', () => {
    expect(YOUNG_COLOR_LIMIT).toBe(6)
    expect(pickProblem({ index: 5, taken: [], young: true })).toBeNull()
    expect(pickProblem({ index: 6, taken: [], young: true })).toBe('color.young')
    expect(availableColors({ taken: [], young: true })).toHaveLength(6)
    expect(resetToAuto()).toEqual({ colorIndex: null })
  })
})

describe('contrast and sync', () => {
  it('keeps the selection fill and the high contrast theme fixed', () => {
    expect(SELECTION_OPACITY).toBe(0.25)
    expect(highContrastUsesOutlines()).toBe(true)
  })

  it('resolves a change last writer wins, and shows a removed member as Former member', () => {
    const local = {
      memberId: 'ann',
      displayName: 'Ann',
      colorIndex: 1,
      updatedAtMs: now,
      removedAtMs: null,
    }
    const newer = { ...local, displayName: 'Annie', updatedAtMs: now + 1 }
    const older = { ...local, displayName: 'Anna', updatedAtMs: now - 1 }
    expect(resolvePresenceRow(local, newer)).toBe(newer)
    expect(resolvePresenceRow(local, older)).toBe(local)
    expect(presenceLabel(newer)).toBe('Annie')
    expect(presenceLabel({ ...newer, removedAtMs: now + 2 })).toBe(FORMER_MEMBER)
    expect(keepsOldNames()).toBe(false)
  })
})

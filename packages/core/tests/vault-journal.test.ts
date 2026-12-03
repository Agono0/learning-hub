import { describe, expect, it } from 'vitest'
import { entryShape, reminder } from '../src/private-vault/journal'
import {
  JOURNAL_LIMITS,
  JOURNAL_MOODS,
  counsellorShare,
  journalLimits,
  leaving,
  moodMark,
  prompt,
  safety,
} from '../src/private-vault'

describe('journal limits', () => {
  it('lists the six things a journal cannot promise', () => {
    expect(journalLimits()).toEqual(JOURNAL_LIMITS)
    expect(JOURNAL_LIMITS.length).toBe(6)
    expect(JOURNAL_LIMITS).toContain('aJournalCannotNoticeDistress')
  })

  it('returns the same list on every call', () => {
    expect(journalLimits()).toBe(JOURNAL_LIMITS)
  })
})

describe('entryShape', () => {
  it('keeps the date as the only plain field', () => {
    const shape = entryShape({ dateUtc: 1_800_000_000_000 })
    expect(shape.plainFields).toEqual(['date'])
    expect(shape.encryptedFields).toEqual(['title', 'body'])
    expect(shape.dateRoundedToDay).toBe(true)
  })

  it('stays out of digests and platform indexes and away from the owner', () => {
    const shape = entryShape({ dateUtc: 0 })
    expect(shape.inDigest).toBe(false)
    expect(shape.ownerReadsIt).toBe(false)
    expect(shape.indexedByPlatform).toBe(false)
  })

  it('admits the server sees how many entries a day holds', () => {
    expect(entryShape({ dateUtc: 0 }).entriesPerDayVisible).toBe(true)
  })
})

describe('prompt', () => {
  it('uses fixed text and never reads an entry', () => {
    const shown = prompt({ enabled: true, chosenAtRandom: true })
    expect(shown.fixedText).toBe(true)
    expect(shown.readsEntries).toBe(false)
    expect(shown.chosenWithoutThePerson).toBe(true)
  })

  it('can be turned off', () => {
    const off = prompt({ enabled: false, chosenAtRandom: false })
    expect(off.canBeTurnedOff).toBe(true)
    expect(off.chosenWithoutThePerson).toBe(false)
  })

  it('ships in Arabic and English and admits a prompt can touch a hard topic', () => {
    const shown = prompt({ enabled: true, chosenAtRandom: false })
    expect(shown.languages).toEqual(['en', 'ar'])
    expect(shown.canTouchAHardTopic).toBe(true)
  })
})

describe('moodMark', () => {
  it('accepts one of the five values and nothing else', () => {
    expect(JOURNAL_MOODS.length).toBe(5)
    expect(moodMark({ mood: 'even', locked: false }).valid).toBe(true)
    expect(moodMark({ mood: 'furious', locked: false }).valid).toBe(false)
  })

  it('draws the chart on the device and stores nothing plain', () => {
    const marked = moodMark({ mood: 'good', locked: false })
    expect(marked.chartOnDevice).toBe(true)
    expect(marked.chartStoredPlain).toBe(false)
    expect(marked.sharedUnlessExported).toBe(false)
  })

  it('shows no chart while the vault is locked', () => {
    expect(moodMark({ mood: 'good', locked: true }).chartShown).toBe(false)
    expect(moodMark({ mood: 'good', locked: false }).chartShown).toBe(true)
  })

  it('admits someone nearby can read the chart', () => {
    expect(moodMark({ mood: 'low', locked: false }).readableBySomeoneNearby).toBe(true)
  })
})

describe('counsellorShare', () => {
  it('shares entry by entry and shows only what was shared', () => {
    const share = counsellorShare({ sharedEntries: 3, ended: false, counsellorName: 'Dr Salma' })
    expect(share.perEntryOrRange).toBe(true)
    expect(share.seesOnlyShared).toBe(true)
    expect(share.shownOnThePersonsScreen).toBe(true)
  })

  it('removes the wrap when the share ends', () => {
    expect(
      counsellorShare({ sharedEntries: 3, ended: true, counsellorName: 'Dr Salma' })
        .wrapRemovedWhenEnded,
    ).toBe(true)
    expect(
      counsellorShare({ sharedEntries: 3, ended: false, counsellorName: 'Dr Salma' })
        .wrapRemovedWhenEnded,
    ).toBe(false)
  })

  it('admits a counsellor keeps what they read', () => {
    expect(
      counsellorShare({ sharedEntries: 1, ended: true, counsellorName: 'x' })
        .counsellorKeepsWhatTheyRead,
    ).toBe(true)
  })
})

describe('reminder', () => {
  it('uses a neutral line that never names the journal', () => {
    const soon = reminder({ allowedWhileLocked: false, locked: false, off: false })
    expect(soon.line).toEqual({ key: 'vault.journal.soon', holdsJournalWord: false })
    expect(soon.showsARoutine).toBe(true)
  })

  it('shows while locked only when the person allowed it', () => {
    expect(reminder({ allowedWhileLocked: true, locked: true, off: false }).showsWhileLocked).toBe(
      true,
    )
    expect(reminder({ allowedWhileLocked: false, locked: true, off: false }).showsWhileLocked).toBe(
      false,
    )
    expect(reminder({ allowedWhileLocked: true, locked: false, off: false }).showsWhileLocked).toBe(
      false,
    )
  })

  it('can be turned off', () => {
    expect(reminder({ allowedWhileLocked: true, locked: true, off: true }).showsWhileLocked).toBe(
      false,
    )
    expect(reminder({ allowedWhileLocked: true, locked: true, off: true }).canBeTurnedOff).toBe(
      true,
    )
  })
})

describe('safety', () => {
  it('reads no entry and notices no distress', () => {
    const links = safety({ region: 'EG' })
    expect(links.scansEntries).toBe(false)
    expect(links.modelReadsEntries).toBe(false)
    expect(links.noticesDistress).toBe(false)
  })

  it('keeps help links in settings and opens them outside the app', () => {
    const links = safety({ region: 'EG' })
    expect(links.helpLinksInSettings).toBe(true)
    expect(links.linksOpenOutside).toBe(true)
    expect(links.canHideLinks).toBe(true)
  })

  it('lists links by region where one is known', () => {
    expect(safety({ region: 'EG' }).linksForRegion).toBe('EG')
    expect(safety({ region: null }).linksForRegion).toBeNull()
  })
})

describe('leaving', () => {
  it('keeps the structure in an encrypted export', () => {
    const exported = leaving({ encrypted: true, confirmed: false })
    expect(exported.made).toBe(true)
    expect(exported.keepsStructure).toBe(true)
    expect(exported.needsConfirm).toBe(false)
  })

  it('needs the confirm for a plain export', () => {
    expect(leaving({ encrypted: false, confirmed: false }).made).toBe(false)
    expect(leaving({ encrypted: false, confirmed: true }).made).toBe(true)
    expect(leaving({ encrypted: false, confirmed: true }).needsConfirm).toBe(true)
  })

  it('erases by key, asks twice and follows the trash rules', () => {
    const erased = leaving({ encrypted: true, confirmed: true })
    expect(erased.eraseByKeyMakesUnreadable).toBe(true)
    expect(erased.eraseAsksTwice).toBe(true)
    expect(erased.trashRulesApply).toBe(true)
    expect(erased.plainExportIsACopy).toBe(true)
  })
})

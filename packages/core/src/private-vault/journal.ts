/**
 * A journal kept in the vault (spec 27.138, ENC-1300..1307).
 *
 * An entry is encrypted from the first key, the date is the only plain field,
 * and no digest, owner or platform index ever reads it. Prompts are fixed text,
 * mood charts are drawn on the device, and sharing goes entry by entry to a
 * named counsellor. Nothing here encrypts or reads entries: callers supply the
 * fields, the picks and the regions.
 */

export const JOURNAL_MOODS = ['low', 'down', 'even', 'good', 'bright'] as const

export const JOURNAL_LIMITS = [
  'aJournalCannotHideTheCountOfEntriesByDay',
  'aJournalCannotNoticeDistress',
  'aJournalCannotStopSomeoneNearbyReadingAChart',
  'aJournalCannotTakeBackWhatACounsellorRead',
  'aJournalCannotProtectAPlainExport',
  'aJournalCannotMakeAPromptSafeForEveryPerson',
] as const

export function journalLimits(): readonly string[] {
  return JOURNAL_LIMITS
}

/** ENC-1300: the body and title are encrypted and the date is the only plain field. */
export function entryShape(input: { dateUtc: number }): {
  plainFields: readonly string[]
  encryptedFields: readonly string[]
  dateRoundedToDay: true
  inDigest: false
  ownerReadsIt: false
  indexedByPlatform: false
  entriesPerDayVisible: true
} {
  return {
    plainFields: ['date'],
    encryptedFields: ['title', 'body'],
    dateRoundedToDay: true,
    inDigest: false,
    ownerReadsIt: false,
    indexedByPlatform: false,
    entriesPerDayVisible: true,
  }
}

/** ENC-1301: prompts are fixed text and choosing one never reads an entry. */
export function prompt(input: { enabled: boolean; chosenAtRandom: boolean }): {
  fixedText: true
  readsEntries: false
  chosenWithoutThePerson: boolean
  canBeTurnedOff: boolean
  languages: readonly string[]
  canTouchAHardTopic: true
} {
  return {
    fixedText: true,
    readsEntries: false,
    chosenWithoutThePerson: input.enabled && input.chosenAtRandom,
    canBeTurnedOff: !input.enabled,
    languages: ['en', 'ar'],
    canTouchAHardTopic: true,
  }
}

/** ENC-1302: a mood is one of five values and the chart is drawn after unlock. */
export function moodMark(input: { mood: string; locked: boolean }): {
  valid: boolean
  values: readonly string[]
  chartOnDevice: true
  chartStoredPlain: false
  chartShown: boolean
  sharedUnlessExported: false
  readableBySomeoneNearby: true
} {
  const valid = (JOURNAL_MOODS as readonly string[]).includes(input.mood)
  return {
    valid,
    values: JOURNAL_MOODS,
    chartOnDevice: true,
    chartStoredPlain: false,
    chartShown: valid && !input.locked,
    sharedUnlessExported: false,
    readableBySomeoneNearby: true,
  }
}

/** ENC-1303: chosen entries go to a named counsellor and the share ends on request. */
export function counsellorShare(input: {
  sharedEntries: number
  ended: boolean
  counsellorName: string
}): {
  perEntryOrRange: true
  seesOnlyShared: true
  shownOnThePersonsScreen: boolean
  wrapRemovedWhenEnded: boolean
  counsellorKeepsWhatTheyRead: true
} {
  return {
    perEntryOrRange: true,
    seesOnlyShared: true,
    shownOnThePersonsScreen: input.counsellorName.length > 0,
    wrapRemovedWhenEnded: input.ended,
    counsellorKeepsWhatTheyRead: true,
  }
}

/** ENC-1304: a reminder shows a neutral line that never names the journal. */
export function reminder(input: { allowedWhileLocked: boolean; locked: boolean; off: boolean }): {
  line: { key: 'vault.journal.soon'; holdsJournalWord: false }
  showsWhileLocked: boolean
  canBeTurnedOff: boolean
  showsARoutine: true
} {
  return {
    line: { key: 'vault.journal.soon', holdsJournalWord: false },
    showsWhileLocked: input.allowedWhileLocked && input.locked && !input.off,
    canBeTurnedOff: input.off,
    showsARoutine: true,
  }
}

/** ENC-1305: no check reads an entry, and help links live in settings. */
export function safety(input: { region: string | null }): {
  scansEntries: false
  modelReadsEntries: false
  helpLinksInSettings: true
  linksOpenOutside: true
  linksForRegion: string | null
  canHideLinks: true
  noticesDistress: false
} {
  return {
    scansEntries: false,
    modelReadsEntries: false,
    helpLinksInSettings: true,
    linksOpenOutside: true,
    linksForRegion: input.region,
    canHideLinks: true,
    noticesDistress: false,
  }
}

/** ENC-1306: an encrypted export keeps the structure, a plain one needs the confirm, and erase is by key. */
export function leaving(input: { encrypted: boolean; confirmed: boolean }): {
  made: boolean
  keepsStructure: boolean
  needsConfirm: boolean
  eraseByKeyMakesUnreadable: true
  eraseAsksTwice: true
  trashRulesApply: true
  plainExportIsACopy: true
} {
  return {
    made: input.encrypted || input.confirmed,
    keepsStructure: input.encrypted,
    needsConfirm: !input.encrypted,
    eraseByKeyMakesUnreadable: true,
    eraseAsksTwice: true,
    trashRulesApply: true,
    plainExportIsACopy: true,
  }
}

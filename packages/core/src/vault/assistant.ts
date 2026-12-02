/**
 * An assistant asked to read a vault item (spec 27.103, ENC-1020..1027).
 *
 * The assistant's default context holds no vault item and no vault title. A person
 * may pick one item for one request, and the pick shows what will be sent and to
 * which service. A sent secret has left the device, and the vault says so.
 */

export const ASSISTANT_LIMITS = [
  'cannotRecallASecretSentToAService',
  'cannotJudgeAServicesStorage',
  'cannotFindASecretTypedIntoAPromptByHand',
  'cannotStopAScreenshotOfAReply',
  'cannotTellASafePromptFromARiskyOne',
  'cannotHideThatAPickHappenedFromTheService',
] as const

export function assistantLimits(): readonly string[] {
  return ASSISTANT_LIMITS
}

/** ENC-1020: nothing from the vault by default, and a pick lasts one request. */
export function assistantContext(input: { pickedItems: number; requestOpen: boolean }): {
  vaultBytesInTheDefaultContext: number
  titlesInTheDefaultContext: number
  pickIsSingleUse: true
  pickExpiresWithTheRequest: true
  pickedItemsInThisRequest: number
  showsWhatIsSentAndWhere: true
  replySavedIntoTheVault: false
} {
  const picked = input.requestOpen ? input.pickedItems : 0
  return {
    vaultBytesInTheDefaultContext: 0,
    titlesInTheDefaultContext: 0,
    pickIsSingleUse: true,
    pickExpiresWithTheRequest: true,
    pickedItemsInThisRequest: picked,
    showsWhatIsSentAndWhere: true,
    replySavedIntoTheVault: false,
  }
}

/** ENC-1021: a title is as hidden as a body, and a skip is a count. */
export function titlesAreSecrets(input: { vaultItemsInFolder: number }): {
  titlesInTheSummary: readonly string[]
  skipped: number
  searchMatchesVaultTitles: false
  renameSuggestionReadsVaultTitles: false
} {
  return {
    titlesInTheSummary: [],
    skipped: input.vaultItemsInFolder,
    searchMatchesVaultTitles: false,
    renameSuggestionReadsVaultTitles: false,
  }
}

/** ENC-1022: a local model reads a picked item without sending it away. */
export function localModel(input: { local: boolean }): {
  runsOnTheDevice: boolean
  outboundRequestCarriesPickedText: boolean
  cacheClearedAfterTheRequest: true
  sheetNamesLocalOrRemote: true
  restrictToLocalOnly: true
} {
  return {
    runsOnTheDevice: input.local,
    outboundRequestCarriesPickedText: !input.local,
    cacheClearedAfterTheRequest: true,
    sheetNamesLocalOrRemote: true,
    restrictToLocalOnly: true,
  }
}

/** ENC-1023: marked parts are removed on the device, and the placeholder holds no length. */
export function redaction(input: { markedParts: number }): {
  removedOnTheDevice: true
  placeholders: readonly string[]
  placeholderRevealsTheLength: false
  previewsTheExactText: true
  warnsOnAPickWithNoMarks: boolean
} {
  const placeholders = Array.from({ length: input.markedParts }, () => '[redacted]')
  return {
    removedOnTheDevice: true,
    placeholders,
    placeholderRevealsTheLength: false,
    previewsTheExactText: true,
    warnsOnAPickWithNoMarks: input.markedParts === 0,
  }
}

/** ENC-1024: nothing read from a vault item outlives the request. */
export function assistantMemory(): {
  contextDroppedAtTheEnd: true
  historyHoldsThePickedBody: false
  historyShowsALabelledPick: true
  turningTheVaultOffRemovesPicks: true
} {
  return {
    contextDroppedAtTheEnd: true,
    historyHoldsThePickedBody: false,
    historyShowsALabelledPick: true,
    turningTheVaultOffRemovesPicks: true,
  }
}

/** ENC-1025: an agent cannot unlock the vault, and an answer covers one item and one use. */
export function agentAccess(input: { agentRequestedUnlock: boolean }): {
  unlockRefused: boolean
  agentHoldsAKey: false
  agentCanAskToReadANamedItem: true
  answerCoversOneItemAndOneUse: true
  needsThePersonsOwnAct: true
} {
  return {
    unlockRefused: input.agentRequestedUnlock,
    agentHoldsAKey: false,
    agentCanAskToReadANamedItem: true,
    answerCoversOneItemAndOneUse: true,
    needsThePersonsOwnAct: true,
  }
}

/** ENC-1026: a pick is logged and what was sent is not. */
export function assistantLog(): {
  fields: readonly string[]
  holdsTextOrTitleOrLength: false
  readableByThePersonWhoPicked: true
  theOwnerSeesCountsOnly: true
} {
  return {
    fields: ['at', 'itemId', 'service'],
    holdsTextOrTitleOrLength: false,
    readableByThePersonWhoPicked: true,
    theOwnerSeesCountsOnly: true,
  }
}

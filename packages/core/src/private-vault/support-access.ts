/**
 * When a support agent has to look (spec 27.83, ENC-820..829).
 *
 * A support agent reads an item only after the owner agrees, the agreement names
 * the agent and the items, and it ends with its window. Ending a window is a
 * permission change; rotation is the only complete end.
 */

export const SUPPORT_ACCESS_LIMITS = [
  'cannotStopAnAgentCopyingWhatTheySaw',
  'cannotEndAFetchedWrapWithoutRotatingTheItemKey',
  'cannotJudgeWhetherARequestIsReasonable',
  'cannotProtectAPersonWhoAgreesUnderPressure',
  'cannotKeepANameFromRevealingSomething',
  'cannotShowWhatTheAgentDidWithTheContent',
] as const

export const SUPPORT_WINDOWS_HOURS = [1, 8, 24] as const
export const SUPPORT_RECORD_DAYS = 365
export const SUPPORT_REPEAT_REQUESTS = 3

export function supportAccessLimits(): readonly string[] {
  return SUPPORT_ACCESS_LIMITS
}

/** ENC-820: support access needs the person's agreement. */
export function supportAgreement(input: {
  ownerAgreed: boolean
  workspaceOwned: boolean
  adminAgreed: boolean
}): {
  opens: boolean
  namesTheAgentAndTheItems: true
  wrapsToTheAgentsIdentity: true
  needsAnAdminForAWorkspaceItem: boolean
  aRefusalIsRecordedWithoutAReason: true
} {
  const needsAdmin = input.workspaceOwned
  return {
    opens: input.ownerAgreed && (!needsAdmin || input.adminAgreed),
    namesTheAgentAndTheItems: true,
    wrapsToTheAgentsIdentity: true,
    needsAnAdminForAWorkspaceItem: needsAdmin,
    aRefusalIsRecordedWithoutAReason: true,
  }
}

/** ENC-821: what a support agent may see. */
export function agentScope(input: { level: 'technical' | 'content' }): {
  level: 'technical' | 'content'
  opensTheBody: boolean
  showsNameSizeAndSyncState: true
  listsOtherItems: false
  canChangeOrDelete: false
  aNameCanRevealALot: true
} {
  return {
    level: input.level,
    opensTheBody: input.level === 'content',
    showsNameSizeAndSyncState: true,
    listsOtherItems: false,
    canChangeOrDelete: false,
    aNameCanRevealALot: true,
  }
}

/** ENC-822: a support window that ends. */
export function supportWindow(input: { hours: number; endedEarly: boolean }): {
  accepted: boolean
  fixedLengths: readonly number[]
  deniesAfterTheWindow: boolean
  aFetchedWrapStaysUsable: boolean
  endingIsAPermissionChangeNotACryptographicOne: true
} {
  const accepted = (SUPPORT_WINDOWS_HOURS as readonly number[]).includes(input.hours)
  return {
    accepted,
    fixedLengths: SUPPORT_WINDOWS_HOURS,
    deniesAfterTheWindow: true,
    aFetchedWrapStaysUsable: true,
    endingIsAPermissionChangeNotACryptographicOne: true,
  }
}

/** ENC-823: a support agent who asks for more. */
export function secondRequest(input: { openAgreementExists: boolean; requestsInADay: number }): {
  refused: boolean
  oneOpenAgreementAtATime: true
  widerScopeNeedsANewAgreement: true
  noticesTheOwner: false
  showsACountAtRequests: number
} {
  return {
    refused: input.openAgreementExists,
    oneOpenAgreementAtATime: true,
    widerScopeNeedsANewAgreement: true,
    noticesTheOwner: false,
    showsACountAtRequests:
      input.requestsInADay >= SUPPORT_REPEAT_REQUESTS
        ? SUPPORT_REPEAT_REQUESTS
        : Number.POSITIVE_INFINITY,
  }
}

/** ENC-824: a support agent on a shared device. */
export function agentClient(): {
  cachesToDisk: false
  clearsAtWindowEnd: true
  clearsAtSignOut: true
  writesARecoveryFile: false
  showsTheRemainingWindow: true
  canCopyIntoANote: false
} {
  return {
    cachesToDisk: false,
    clearsAtWindowEnd: true,
    clearsAtSignOut: true,
    writesARecoveryFile: false,
    showsTheRemainingWindow: true,
    canCopyIntoANote: false,
  }
}

/** ENC-825: the record of support access. */
export function supportRecord(input: { personal: boolean }): {
  fields: readonly string[]
  holdsContent: false
  holdsNames: false
  ownerSeesItWithoutAsking: true
  keptForDays: number
  visibleToAnAdmin: boolean
} {
  return {
    fields: ['agent', 'itemIds', 'level', 'window', 'openTimes'],
    holdsContent: false,
    holdsNames: false,
    ownerSeesItWithoutAsking: true,
    keptForDays: SUPPORT_RECORD_DAYS,
    visibleToAnAdmin: !input.personal,
  }
}

/** ENC-826: a support agreement for an item under a hold. */
export function agreementUnderAHold(input: { holdPlacedDuringTheWindow: boolean }): {
  agreementWorks: true
  recordsTheHold: boolean
  agentCanChangeOrDelete: false
  windowContinues: true
} {
  return {
    agreementWorks: true,
    recordsTheHold: true,
    agentCanChangeOrDelete: false,
    windowContinues: true,
  }
}

/** ENC-827: a support agent whose own account is compromised. */
export function disabledAgent(): {
  removesItsWraps: true
  endsItsAgreements: true
  tellsTheOwnersOnce: true
  deniedAtTheNextRequest: true
  aFetchedWrapStaysUsable: true
  needsANewIdentity: true
} {
  return {
    removesItsWraps: true,
    endsItsAgreements: true,
    tellsTheOwnersOnce: true,
    deniedAtTheNextRequest: true,
    aFetchedWrapStaysUsable: true,
    needsANewIdentity: true,
  }
}

/** ENC-828: a support agreement the person cannot read. */
export function plainWordsScreen(): {
  consequences: readonly string[]
  noJargon: true
  namesTheAgentsOrganization: true
  refuseAsProminentAsAgree: true
  sameWordingEverywhere: true
} {
  return {
    consequences: ['the agent can open these items', 'for this long', 'at this level'],
    noJargon: true,
    namesTheAgentsOrganization: true,
    refuseAsProminentAsAgree: true,
    sameWordingEverywhere: true,
  }
}

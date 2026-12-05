import { describe, expect, it } from 'vitest'
import {
  SUPPORT_ACCESS_LIMITS,
  SUPPORT_RECORD_DAYS,
  SUPPORT_REPEAT_REQUESTS,
  SUPPORT_WINDOWS_HOURS,
  agentClient,
  agentScope,
  agreementUnderAHold,
  disabledAgent,
  plainWordsScreen,
  secondRequest,
  supportAccessLimits,
  supportAgreement,
  supportRecord,
  supportWindow,
} from '../src/private-vault'

describe('support access limits', () => {
  it('states the six things support access cannot promise', () => {
    expect(supportAccessLimits()).toEqual(SUPPORT_ACCESS_LIMITS)
    expect(SUPPORT_ACCESS_LIMITS.length).toBe(6)
    expect(SUPPORT_WINDOWS_HOURS).toEqual([1, 8, 24])
  })
})

describe('supportAgreement', () => {
  it('opens nothing without the owner agreement', () => {
    const refused = supportAgreement({
      ownerAgreed: false,
      workspaceOwned: false,
      adminAgreed: true,
    })
    expect(refused.opens).toBe(false)
    expect(refused.namesTheAgentAndTheItems).toBe(true)
    expect(refused.wrapsToTheAgentsIdentity).toBe(true)
    expect(refused.aRefusalIsRecordedWithoutAReason).toBe(true)
  })

  it('needs an admin for a workspace item', () => {
    expect(
      supportAgreement({ ownerAgreed: true, workspaceOwned: true, adminAgreed: false }).opens,
    ).toBe(false)
    expect(
      supportAgreement({ ownerAgreed: true, workspaceOwned: true, adminAgreed: true })
        .needsAnAdminForAWorkspaceItem,
    ).toBe(true)
    expect(
      supportAgreement({ ownerAgreed: true, workspaceOwned: false, adminAgreed: false }).opens,
    ).toBe(true)
  })
})

describe('agentScope', () => {
  it('opens no body at the technical level', () => {
    const technical = agentScope({ level: 'technical' })
    expect(technical.opensTheBody).toBe(false)
    expect(technical.showsNameSizeAndSyncState).toBe(true)
    expect(technical.listsOtherItems).toBe(false)
    expect(technical.canChangeOrDelete).toBe(false)
    expect(technical.aNameCanRevealALot).toBe(true)
  })

  it('opens the body at the content level', () => {
    expect(agentScope({ level: 'content' }).opensTheBody).toBe(true)
  })
})

describe('supportWindow', () => {
  it('accepts the three fixed lengths only', () => {
    expect(supportWindow({ hours: 1, endedEarly: false }).accepted).toBe(true)
    expect(supportWindow({ hours: 8, endedEarly: false }).accepted).toBe(true)
    expect(supportWindow({ hours: 24, endedEarly: false }).accepted).toBe(true)
    expect(supportWindow({ hours: 48, endedEarly: false }).accepted).toBe(false)
  })

  it('denies after the window and admits a fetched wrap stays usable', () => {
    const window = supportWindow({ hours: 1, endedEarly: true })
    expect(window.deniesAfterTheWindow).toBe(true)
    expect(window.aFetchedWrapStaysUsable).toBe(true)
    expect(window.endingIsAPermissionChangeNotACryptographicOne).toBe(true)
    expect(window.fixedLengths).toEqual([1, 8, 24])
  })
})

describe('secondRequest', () => {
  it('refuses a second request while one is open', () => {
    const refused = secondRequest({ openAgreementExists: true, requestsInADay: 1 })
    expect(refused.refused).toBe(true)
    expect(refused.oneOpenAgreementAtATime).toBe(true)
    expect(refused.widerScopeNeedsANewAgreement).toBe(true)
    expect(refused.noticesTheOwner).toBe(false)
  })

  it('shows a count at three requests in a day', () => {
    expect(
      secondRequest({ openAgreementExists: false, requestsInADay: SUPPORT_REPEAT_REQUESTS })
        .showsACountAtRequests,
    ).toBe(3)
    expect(
      secondRequest({ openAgreementExists: false, requestsInADay: 2 }).showsACountAtRequests,
    ).toBe(Number.POSITIVE_INFINITY)
  })
})

describe('agentClient', () => {
  it('keeps nothing on disk and shows the remaining window', () => {
    const client = agentClient()
    expect(client.cachesToDisk).toBe(false)
    expect(client.clearsAtWindowEnd).toBe(true)
    expect(client.clearsAtSignOut).toBe(true)
    expect(client.writesARecoveryFile).toBe(false)
    expect(client.showsTheRemainingWindow).toBe(true)
    expect(client.canCopyIntoANote).toBe(false)
  })
})

describe('supportRecord', () => {
  it('records ids and times and no content or names', () => {
    const record = supportRecord({ personal: false })
    expect(record.fields).toEqual(['agent', 'itemIds', 'level', 'window', 'openTimes'])
    expect(record.holdsContent).toBe(false)
    expect(record.holdsNames).toBe(false)
    expect(record.ownerSeesItWithoutAsking).toBe(true)
    expect(record.keptForDays).toBe(SUPPORT_RECORD_DAYS)
    expect(record.visibleToAnAdmin).toBe(true)
  })

  it('keeps a personal record away from an admin', () => {
    expect(supportRecord({ personal: true }).visibleToAnAdmin).toBe(false)
  })
})

describe('agreementUnderAHold', () => {
  it('records the hold and leaves the window running', () => {
    const held = agreementUnderAHold({ holdPlacedDuringTheWindow: true })
    expect(held.agreementWorks).toBe(true)
    expect(held.recordsTheHold).toBe(true)
    expect(held.agentCanChangeOrDelete).toBe(false)
    expect(held.windowContinues).toBe(true)
  })
})

describe('disabledAgent', () => {
  it('ends every agreement and tells the owners once', () => {
    const disabled = disabledAgent()
    expect(disabled.removesItsWraps).toBe(true)
    expect(disabled.endsItsAgreements).toBe(true)
    expect(disabled.tellsTheOwnersOnce).toBe(true)
    expect(disabled.deniedAtTheNextRequest).toBe(true)
    expect(disabled.aFetchedWrapStaysUsable).toBe(true)
    expect(disabled.needsANewIdentity).toBe(true)
  })
})

describe('plainWordsScreen', () => {
  it('lists three consequences with a refuse action as prominent as agree', () => {
    const screen = plainWordsScreen()
    expect(screen.consequences.length).toBe(3)
    expect(screen.noJargon).toBe(true)
    expect(screen.namesTheAgentsOrganization).toBe(true)
    expect(screen.refuseAsProminentAsAgree).toBe(true)
    expect(screen.sameWordingEverywhere).toBe(true)
  })
})

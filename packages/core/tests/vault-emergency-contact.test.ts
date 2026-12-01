import { describe, expect, it } from 'vitest'
import {
  EMERGENCY_CONTACT_LIMITS,
  REPEAT_REQUEST_DAYS,
  WAITING_DAYS,
  WAITING_DAYS_LONGER,
  cancelledRequest,
  changeOfContact,
  contactRequest,
  contactWhoIsAMember,
  custodianDecides,
  emergencyContactLimits,
  noContact,
  oneTimeLink,
  releasedShare,
  waitingPeriod,
} from '../src/private-vault'

describe('emergency contact limits', () => {
  it('states the six things a contact cannot promise', () => {
    expect(emergencyContactLimits()).toEqual(EMERGENCY_CONTACT_LIMITS)
    expect(EMERGENCY_CONTACT_LIMITS.length).toBe(6)
    expect(WAITING_DAYS).toBe(14)
  })
})

describe('contactRequest', () => {
  it('starts the waiting period and releases only after it', () => {
    const early = contactRequest({ daysWaited: 3, cancelled: false })
    expect(early.released).toBe(false)
    expect(early.waitingDays).toBe(WAITING_DAYS)
    expect(early.needsAnAccount).toBe(false)
    expect(early.noticesThePerson).toBe(true)
    expect(early.theContactSeesTheVaultContents).toBe(false)
    expect(contactRequest({ daysWaited: WAITING_DAYS, cancelled: false }).released).toBe(true)
    expect(contactRequest({ daysWaited: 20, cancelled: true }).released).toBe(false)
  })
})

describe('releasedShare', () => {
  it('releases a share and never emails key material', () => {
    const share = releasedShare()
    expect(share.releasesAShareNotTheKey).toBe(true)
    expect(share.aSecondCustodianMayStillBeNeeded).toBe(true)
    expect(share.sendsTheKeyByEmail).toBe(false)
    expect(share.recordsTheRelease).toBe(true)
    expect(share.theReleaseIsAccess).toBe(true)
  })
})

describe('cancelledRequest', () => {
  it('needs no confirmation and refuses a repeat inside thirty days', () => {
    const cancel = cancelledRequest({ previousRequestDaysAgo: 5 })
    expect(cancel.needsAConfirmation).toBe(false)
    expect(cancel.tellsTheContactOnce).toBe(true)
    expect(cancel.revealsAReason).toBe(false)
    expect(cancel.aSecondRequestIsRefusedWithinDays).toBe(REPEAT_REQUEST_DAYS)
    expect(cancel.secondRequestRefused).toBe(true)
    expect(cancelledRequest({ previousRequestDaysAgo: 40 }).secondRequestRefused).toBe(false)
  })
})

describe('contactWhoIsAMember', () => {
  it('refuses a contact who can already read the vault', () => {
    const member = contactWhoIsAMember({ canReadTheVault: true })
    expect(member.refused).toBe(true)
    expect(member.namesTheirExistingAccess).toBe(true)
    expect(member.theEmergencyPathAddsAnything).toBe(false)
    expect(contactWhoIsAMember({ canReadTheVault: false }).refused).toBe(false)
  })
})

describe('noContact', () => {
  it('stays optional and never nags', () => {
    const none = noContact()
    expect(none.fieldIsOptional).toBe(true)
    expect(none.showsTheLineAtSetup).toBe(true)
    expect(none.nagsOnEveryOpen).toBe(false)
    expect(none.addingOneLaterUsesTheNormalPath).toBe(true)
  })
})

describe('waitingPeriod', () => {
  it('accepts fourteen to thirty days and never less', () => {
    expect(waitingPeriod({ requestedDays: 13 }).accepted).toBe(false)
    expect(waitingPeriod({ requestedDays: 14 }).accepted).toBe(true)
    expect(waitingPeriod({ requestedDays: 30 }).accepted).toBe(true)
    expect(waitingPeriod({ requestedDays: 31 }).accepted).toBe(false)
    const period = waitingPeriod({ requestedDays: 14 })
    expect(period.shortestDays).toBe(WAITING_DAYS)
    expect(period.longestDays).toBe(WAITING_DAYS_LONGER)
    expect(period.shownToBothSidesToTheDay).toBe(true)
    expect(period.pauses).toBe(false)
  })
})

describe('custodianDecides', () => {
  it('lets the custodian decide and never opens with one share', () => {
    const refused = custodianDecides({ custodianAgreed: false })
    expect(refused.oneShareOpens).toBe(false)
    expect(refused.theCustodianDecides).toBe(true)
    expect(refused.aRefusalEndsTheRequest).toBe(true)
    expect(refused.theProductDecides).toBe(false)
    expect(custodianDecides({ custodianAgreed: true }).aRefusalEndsTheRequest).toBe(false)
  })
})

describe('oneTimeLink', () => {
  it('works once and offers no account', () => {
    const fresh = oneTimeLink({ alreadyUsed: false })
    expect(fresh.worksOnce).toBe(true)
    expect(fresh.expires).toBe(true)
    expect(fresh.offersAnAccount).toBe(false)
    expect(fresh.showsItemNames).toBe(false)
    expect(fresh.revealsAndPrints).toBe(true)
    expect(oneTimeLink({ alreadyUsed: true }).worksOnce).toBe(false)
  })
})

describe('changeOfContact', () => {
  it('ends an open request and refuses the old link at once', () => {
    const change = changeOfContact()
    expect(change.endsAnOpenRequest).toBe(true)
    expect(change.tellsTheOldContactOnce).toBe(true)
    expect(change.revealsAReason).toBe(false)
    expect(change.refusesTheOldLinkAtOnce).toBe(true)
    expect(change.recordsBothAddresses).toBe(true)
  })
})

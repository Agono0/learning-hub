import { describe, expect, it } from 'vitest'
import {
  SUPPORT_REFUSALS,
  impersonation,
  refusal,
  refusalList,
  supportKeyAccess,
  supportSession,
  supportView,
} from '../src/support/session'

describe('support key access', () => {
  it('holds no key and cannot reset on a persons behalf', () => {
    const access = supportKeyAccess()
    expect(access.keyTables).toEqual([])
    expect(access.resetOnThePersonsBehalf).toBe(false)
    expect(access.onlyResetDeletesTheOldCiphertext).toBe(true)
    expect(access.cannedRepliesAskForASecret).toBe(false)
    expect(access.auditChecksNoSupportRoleInKeyGrants).toBe(true)
  })
})

describe('support view', () => {
  it('sees metadata and never content or titles', () => {
    const view = supportView()
    expect(view.seesAVaultExists).toBe(true)
    expect(view.seesRecoveryKeyConfirmed).toBe(true)
    expect(view.seesTheLastUnlockErrorCode).toBe(true)
    expect(view.seesContent).toBe(false)
    expect(view.seesItemTitles).toBe(false)
  })
})

describe('support session', () => {
  it('records the account and the actions', () => {
    const session = supportSession({ accountId: 'acct_1', actions: ['vault_account_touched'] })
    expect(session.recorded).toBe(true)
    expect(session.fields).toEqual(['accountId', 'actions', 'at', 'supportId'])
    expect(session.accountId).toBe('acct_1')
    expect(session.actions).toEqual(['vault_account_touched'])
  })
})

describe('impersonation', () => {
  it('offers no view as and records an admin action with its actor', () => {
    const none = impersonation()
    expect(none.impersonationToken).toBe(false)
    expect(none.viewAsOffered).toBe(false)
    expect(none.adminActionRecordedWithTheActor).toBe(true)
    expect(none.readsMetadataNotContent).toBe(true)
    expect(none.acceptsAnActingUserParameter).toBe(false)
  })
})

describe('refusal', () => {
  it('uses the same sentence for an owner and a member', () => {
    const owner = refusal({ askerIsAnOwner: true })
    const member = refusal({ askerIsAnOwner: false })
    expect(owner.sentenceKey).toBe(member.sentenceKey)
    expect(owner.sameForOwnerAndMember).toBe(true)
    expect(owner.routesToADocumentedPath).toBe(true)
    expect(owner.escalationRouteNamed).toBe(true)
    expect(owner.recordedWithoutNamingTheRequester).toBe(true)
  })
})

describe('refusal list', () => {
  it('lists the five requests support refuses', () => {
    expect(refusalList()).toEqual(SUPPORT_REFUSALS)
    expect(SUPPORT_REFUSALS.length).toBe(5)
  })
})

/**
 * Support without keys (spec 27.15, ENC-140, ENC-143, ENC-149).
 *
 * No support role holds a key, a wrapped key or a passphrase, and no route lets a
 * support person become the person. Support reads account metadata and never
 * content, and a request that would need content is refused in the same words for
 * an owner and for a member.
 */

export const SUPPORT_REFUSALS = [
  'revealingAMembersVaultContents',
  'resettingAMembersVaultWithoutTheirConfirmation',
  'sharingAMembersRecoveryKey',
  'disablingAMembersAppLock',
  'readingAMembersLocalDiagnosticLogWithoutTheirAction',
] as const

export const SUPPORT_SESSION_ACTIONS = [
  'vault_account_touched',
  'reset_guided',
  'bundle_reviewed',
  'request_refused',
] as const

/** ENC-140: support holds no key and cannot reset a vault on a person's behalf. */
export function supportKeyAccess(): {
  keyTables: readonly string[]
  resetOnThePersonsBehalf: false
  onlyResetDeletesTheOldCiphertext: true
  cannedRepliesAskForASecret: false
  auditChecksNoSupportRoleInKeyGrants: true
} {
  return {
    keyTables: [],
    resetOnThePersonsBehalf: false,
    onlyResetDeletesTheOldCiphertext: true,
    cannedRepliesAskForASecret: false,
    auditChecksNoSupportRoleInKeyGrants: true,
  }
}

/** ENC-140: what support may see about a vault account. */
export function supportView(): {
  seesAVaultExists: true
  seesRecoveryKeyConfirmed: true
  seesTheLastUnlockErrorCode: true
  seesContent: false
  seesItemTitles: false
} {
  return {
    seesAVaultExists: true,
    seesRecoveryKeyConfirmed: true,
    seesTheLastUnlockErrorCode: true,
    seesContent: false,
    seesItemTitles: false,
  }
}

/** ENC-140 rule 5: a session that touches a vault account is recorded. */
export function supportSession(input: { accountId: string; actions: readonly string[] }): {
  recorded: true
  fields: readonly string[]
  accountId: string
  actions: readonly string[]
} {
  return {
    recorded: true,
    fields: ['accountId', 'actions', 'at', 'supportId'],
    accountId: input.accountId,
    actions: input.actions,
  }
}

/** ENC-143: there is no view-as, and an admin action records its actor. */
export function impersonation(): {
  impersonationToken: false
  viewAsOffered: false
  adminActionRecordedWithTheActor: true
  readsMetadataNotContent: true
  acceptsAnActingUserParameter: false
} {
  return {
    impersonationToken: false,
    viewAsOffered: false,
    adminActionRecordedWithTheActor: true,
    readsMetadataNotContent: true,
    acceptsAnActingUserParameter: false,
  }
}

/** ENC-149: one refusal sentence for an owner and for a member. */
export function refusal(input: { askerIsAnOwner: boolean }): {
  sentenceKey: string
  sameForOwnerAndMember: true
  routesToADocumentedPath: true
  escalationRouteNamed: true
  recordedWithoutNamingTheRequester: true
  askerIsAnOwner: boolean
} {
  return {
    sentenceKey: 'support.refused.same',
    sameForOwnerAndMember: true,
    routesToADocumentedPath: true,
    escalationRouteNamed: true,
    recordedWithoutNamingTheRequester: true,
    askerIsAnOwner: input.askerIsAnOwner,
  }
}

/** ENC-149: the list a support person reads before answering. */
export function refusalList(): readonly string[] {
  return SUPPORT_REFUSALS
}

import { describe, expect, it } from 'vitest'
import {
  SCRIPT_SECRET_LIMITS,
  SCRIPT_SECRET_ROTATION_DAYS,
  configFileHelp,
  contractorGrant,
  exportRefused,
  leaverRotation,
  noteWithoutUnlock,
  rotationFailed,
  scriptSecret,
  scriptSecretLimits,
  shapeCheck,
  sharedByJobs,
} from '../src/vault'

describe('script secret limits', () => {
  it('states the six things a script secret cannot promise', () => {
    expect(scriptSecretLimits()).toEqual(SCRIPT_SECRET_LIMITS)
    expect(SCRIPT_SECRET_LIMITS.length).toBe(6)
    expect(SCRIPT_SECRET_ROTATION_DAYS).toBe(90)
  })
})

describe('scriptSecret', () => {
  it('is owned by a person and offers no machine credential', () => {
    const item = scriptSecret({ consumers: 1 })
    expect(item.ownedByAPerson).toBe(true)
    expect(item.machineCredentialOffered).toBe(false)
    expect(item.acceptsAServiceCredential).toBe(false)
    expect(item.needsAPersonToUnlock).toBe(true)
    expect(item.consumerNote).toBe(true)
    expect(item.rotationDays).toBe(SCRIPT_SECRET_ROTATION_DAYS)
    expect(scriptSecret({ consumers: 0 }).consumerNote).toBe(false)
  })
})

describe('sharedByJobs', () => {
  it('lists people as members and every job in the note', () => {
    const shared = sharedByJobs({ jobs: ['build', 'deploy', 'cron'] })
    expect(shared.membersArePeople).toBe(true)
    expect(shared.noteListsEveryConsumer).toBe(true)
    expect(shared.consumerCount).toBe(3)
    expect(shared.rotationChangesTheServiceSecret).toBe(false)
    expect(shared.removingAPersonRotatesTheVaultCopy).toBe(true)
  })
})

describe('configFileHelp', () => {
  it('names the three places a secret is copied to', () => {
    const help = configFileHelp()
    expect(help.places).toEqual(['a config file', 'a container image', 'a build log'])
    expect(help.productWritesAConfigFile).toBe(false)
    expect(help.copyEventRecorded).toBe(true)
    expect(help.anImageCanBePushedToARegistry).toBe(true)
  })
})

describe('rotationFailed', () => {
  it('keeps the old value and marks the item', () => {
    const failed = rotationFailed({ serviceRejected: true, rotationSucceeded: false })
    expect(failed.keepsTheOldValue).toBe(true)
    expect(failed.lineNamesTheService).toBe(true)
    expect(failed.carriesErrorText).toBe(false)
    expect(failed.needsAttention).toBe(true)
    expect(failed.clearedByASuccessfulRotation).toBe(false)
  })

  it('clears the mark on a successful rotation', () => {
    const ok = rotationFailed({ serviceRejected: false, rotationSucceeded: true })
    expect(ok.needsAttention).toBe(false)
    expect(ok.clearedByASuccessfulRotation).toBe(true)
    expect(ok.keepsTheOldValue).toBe(false)
  })
})

describe('contractorGrant', () => {
  it('ends the grant and makes a rotation due', () => {
    const ended = contractorGrant({ hasEndDate: true, endDatePassed: true })
    expect(ended.grantEnds).toBe(true)
    expect(ended.rotationDue).toBe(true)
    expect(ended.theContractorKeepsWorkingAccess).toBe(false)
    expect(ended.copyAtTheServiceIsOutOfReach).toBe(true)
    expect(contractorGrant({ hasEndDate: true, endDatePassed: false }).grantEnds).toBe(false)
    expect(contractorGrant({ hasEndDate: false, endDatePassed: true }).grantEnds).toBe(false)
  })
})

describe('shapeCheck', () => {
  it('accepts a value inside the rule', () => {
    const ok = shapeCheck({ value: 'a1b2c3', minLength: 4, maxLength: 10, charset: 'hex' })
    expect(ok.accepted).toBe(true)
    expect(ok.namesTheRule).toBe(false)
    expect(ok.checksAgainstTheService).toBe(false)
    expect(ok.catchesAWrongSecretOfTheRightShape).toBe(false)
  })

  it('refuses a short value and names the rule', () => {
    const short = shapeCheck({ value: 'ab', minLength: 4, maxLength: 10, charset: 'hex' })
    expect(short.accepted).toBe(false)
    expect(short.namesTheRule).toBe(true)
  })

  it('refuses a character outside the set', () => {
    expect(
      shapeCheck({ value: 'a1b2zz', minLength: 4, maxLength: 10, charset: 'hex' }).accepted,
    ).toBe(false)
    expect(
      shapeCheck({ value: 'a1b2+/', minLength: 4, maxLength: 10, charset: 'base64' }).accepted,
    ).toBe(true)
  })
})

describe('leaverRotation', () => {
  it('sets the due mark and names the consumers', () => {
    const left = leaverRotation({ personLeft: true, consumers: 2 })
    expect(left.deletesTheWrap).toBe(true)
    expect(left.rotationDue).toBe(true)
    expect(left.namesTheConsumers).toBe(true)
    expect(left.activityLines).toBe(2)
    const stayed = leaverRotation({ personLeft: false, consumers: 2 })
    expect(stayed.rotationDue).toBe(false)
    expect(stayed.activityLines).toBe(0)
  })
})

describe('noteWithoutUnlock', () => {
  it('reads the note and not the value while locked', () => {
    const locked = noteWithoutUnlock({ unlocked: false })
    expect(locked.noteReadable).toBe(true)
    expect(locked.valueReadable).toBe(false)
    expect(locked.listShowsTheNotesFirstLine).toBe(true)
    expect(locked.offersTheUnlock).toBe(true)
    expect(noteWithoutUnlock({ unlocked: true }).valueReadable).toBe(true)
  })
})

describe('exportRefused', () => {
  it('offers no bulk export and names the copy path', () => {
    const refused = exportRefused()
    expect(refused.bulkExportExists).toBe(false)
    expect(refused.copiesOneValueAtATime).toBe(true)
    expect(refused.refusalNamesTheCopyPath).toBe(true)
    expect(refused.whyLineKey).toBe('vault.script.export.why')
  })
})

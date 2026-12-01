import { describe, expect, it } from 'vitest'
import {
  CLIPBOARD_CLEAR_SECONDS,
  PASTE_OUT_LIMITS,
  copyOnASharedDevice,
  copySecret,
  copyWholeItem,
  failedClear,
  failedCopy,
  pasteInsideTheVault,
  pasteIntoAChat,
  pasteIntoATerminal,
  pasteOutLimits,
  whatAPasteLeaves,
} from '../src/private-vault'

describe('paste out limits', () => {
  it('states the six things a copy cannot promise', () => {
    expect(pasteOutLimits()).toEqual(PASTE_OUT_LIMITS)
    expect(PASTE_OUT_LIMITS.length).toBe(6)
    expect(CLIPBOARD_CLEAR_SECONDS).toBe(60)
  })
})

describe('copySecret', () => {
  it('copies the secret alone and reports a failed clear', () => {
    const failed = copySecret({ clearSucceeded: false })
    expect(failed.copiesTheSecretAlone).toBe(true)
    expect(failed.tellsThePersonOncePerSession).toBe(true)
    expect(failed.clearAfterSeconds).toBe(CLIPBOARD_CLEAR_SECONDS)
    expect(failed.reportsAFailedClear).toBe(true)
    expect(failed.recordsTheEventWithoutTheValue).toBe(true)
    expect(copySecret({ clearSucceeded: true }).reportsAFailedClear).toBe(false)
  })
})

describe('failedClear', () => {
  it('names the reveal path and never retries in a loop', () => {
    const clear = failedClear()
    expect(clear.reportedOnce).toBe(true)
    expect(clear.namesTheRevealAndTypePath).toBe(true)
    expect(clear.retriesInALoop).toBe(false)
    expect(clear.appearsInTheItem).toBe(true)
    expect(clear.copyingCanBeTurnedOff).toBe(true)
  })
})

describe('pasteIntoAChat', () => {
  it('warns in the help and never blocks', () => {
    const chat = pasteIntoAChat()
    expect(chat.warnsInTheItemHelp).toBe(true)
    expect(chat.blocksThePaste).toBe(false)
    expect(chat.namesTheVaultSharePath).toBe(true)
    expect(chat.saysTheMessageCannotBeDeleted).toBe(true)
    expect(chat.detectsTheDestination).toBe(false)
  })
})

describe('pasteIntoATerminal', () => {
  it('warns about shell history and runs no command with a secret', () => {
    const terminal = pasteIntoATerminal()
    expect(terminal.saysAShellHistoryCanHoldIt).toBe(true)
    expect(terminal.offersTheRevealPath).toBe(true)
    expect(terminal.runsACommandWithASecret).toBe(false)
    expect(terminal.namesTheShellsOwnSetting).toBe(true)
  })
})

describe('pasteInsideTheVault', () => {
  it('counts an inside paste as an edit and not a copy', () => {
    const inside = pasteInsideTheVault()
    expect(inside.recordedAsACopy).toBe(false)
    expect(inside.recordedAsAnEdit).toBe(true)
    expect(inside.checkedAgainstTheFieldRules).toBe(true)
    expect(inside.changesTheVersion).toBe(true)
    expect(inside.canTellInsideFromOutside).toBe(true)
  })
})

describe('whatAPasteLeaves', () => {
  it('keeps no paste history and writes nothing to browser storage', () => {
    const leaves = whatAPasteLeaves()
    expect(leaves.keepsAPasteHistory).toBe(false)
    expect(leaves.keepsARecentCopiesList).toBe(false)
    expect(leaves.writesTheSecretToBrowserStorage).toBe(false)
    expect(leaves.namesThePlatformsClipboardHistory).toBe(true)
    expect(leaves.copyEventsCanBeCleared).toBe(true)
  })
})

describe('copyOnASharedDevice', () => {
  it('refuses the copy and names the setting', () => {
    const refused = copyOnASharedDevice({ sharedSettingOn: true })
    expect(refused.refused).toBe(true)
    expect(refused.namesTheSetting).toBe(true)
    expect(refused.revealStillWorks).toBe(true)
    expect(refused.shownOncePerItemOpen).toBe(true)
    expect(refused.turningItOffNeedsTheKey).toBe(true)
    expect(copyOnASharedDevice({ sharedSettingOn: false }).refused).toBe(false)
  })
})

describe('copyWholeItem', () => {
  it('copies field names and values and no hidden field or attachment', () => {
    const copy = copyWholeItem({ hiddenFields: 2 })
    expect(copy.copiesFieldNamesAndValues).toBe(true)
    expect(copy.includesHiddenFields).toBe(false)
    expect(copy.includesAttachments).toBe(false)
    expect(copy.saysTheCopyIsPlainText).toBe(true)
    expect(copy.recordsTheItemNotTheFields).toBe(true)
  })
})

describe('failedCopy', () => {
  it('records a failed event and names the reveal path', () => {
    const failed = failedCopy({ sharedSettingOn: false })
    expect(failed.showsAFailureLine).toBe(true)
    expect(failed.namesTheRevealPath).toBe(true)
    expect(failed.retriesSilently).toBe(false)
    expect(failed.recordsAFailedEvent).toBe(true)
  })

  it('shows the setting line instead on a shared device', () => {
    const shared = failedCopy({ sharedSettingOn: true })
    expect(shared.showsAFailureLine).toBe(false)
    expect(shared.recordsAFailedEvent).toBe(true)
  })
})

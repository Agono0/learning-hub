import { describe, expect, it } from 'vitest'
import {
  ASSISTANT_LIMITS,
  agentAccess,
  assistantContext,
  assistantLimits,
  assistantLog,
  assistantMemory,
  localModel,
  redaction,
  titlesAreSecrets,
} from '../src/vault'

describe('assistant limits', () => {
  it('states the six things an assistant cannot promise', () => {
    expect(assistantLimits()).toEqual(ASSISTANT_LIMITS)
    expect(ASSISTANT_LIMITS.length).toBe(6)
  })
})

describe('assistantContext', () => {
  it('carries no vault bytes or titles by default', () => {
    const empty = assistantContext({ pickedItems: 0, requestOpen: true })
    expect(empty.vaultBytesInTheDefaultContext).toBe(0)
    expect(empty.titlesInTheDefaultContext).toBe(0)
    expect(empty.pickedItemsInThisRequest).toBe(0)
    expect(empty.pickIsSingleUse).toBe(true)
    expect(empty.pickExpiresWithTheRequest).toBe(true)
    expect(empty.showsWhatIsSentAndWhere).toBe(true)
    expect(empty.replySavedIntoTheVault).toBe(false)
  })

  it('drops a pick when the request is over', () => {
    expect(assistantContext({ pickedItems: 2, requestOpen: true }).pickedItemsInThisRequest).toBe(2)
    expect(assistantContext({ pickedItems: 2, requestOpen: false }).pickedItemsInThisRequest).toBe(
      0,
    )
  })
})

describe('titlesAreSecrets', () => {
  it('summarises a folder with a skip count and no titles', () => {
    const summary = titlesAreSecrets({ vaultItemsInFolder: 3 })
    expect(summary.titlesInTheSummary).toEqual([])
    expect(summary.skipped).toBe(3)
    expect(summary.searchMatchesVaultTitles).toBe(false)
    expect(summary.renameSuggestionReadsVaultTitles).toBe(false)
  })
})

describe('localModel', () => {
  it('sends nothing off the device on a local run', () => {
    const local = localModel({ local: true })
    expect(local.runsOnTheDevice).toBe(true)
    expect(local.outboundRequestCarriesPickedText).toBe(false)
    expect(local.cacheClearedAfterTheRequest).toBe(true)
    expect(local.sheetNamesLocalOrRemote).toBe(true)
    expect(local.restrictToLocalOnly).toBe(true)
    expect(localModel({ local: false }).outboundRequestCarriesPickedText).toBe(true)
  })
})

describe('redaction', () => {
  it('replaces marked parts with a placeholder that holds no length', () => {
    const marked = redaction({ markedParts: 2 })
    expect(marked.removedOnTheDevice).toBe(true)
    expect(marked.placeholders).toEqual(['[redacted]', '[redacted]'])
    expect(marked.placeholderRevealsTheLength).toBe(false)
    expect(marked.previewsTheExactText).toBe(true)
    expect(marked.warnsOnAPickWithNoMarks).toBe(false)
    expect(redaction({ markedParts: 0 }).warnsOnAPickWithNoMarks).toBe(true)
  })
})

describe('assistantMemory', () => {
  it('keeps no picked body in history', () => {
    const memory = assistantMemory()
    expect(memory.contextDroppedAtTheEnd).toBe(true)
    expect(memory.historyHoldsThePickedBody).toBe(false)
    expect(memory.historyShowsALabelledPick).toBe(true)
    expect(memory.turningTheVaultOffRemovesPicks).toBe(true)
  })
})

describe('agentAccess', () => {
  it('refuses an agent unlock and needs the person act', () => {
    expect(agentAccess({ agentRequestedUnlock: true }).unlockRefused).toBe(true)
    const asked = agentAccess({ agentRequestedUnlock: false })
    expect(asked.agentHoldsAKey).toBe(false)
    expect(asked.agentCanAskToReadANamedItem).toBe(true)
    expect(asked.answerCoversOneItemAndOneUse).toBe(true)
    expect(asked.needsThePersonsOwnAct).toBe(true)
  })
})

describe('assistantLog', () => {
  it('logs the time, the item and the service and nothing else', () => {
    const log = assistantLog()
    expect(log.fields).toEqual(['at', 'itemId', 'service'])
    expect(log.holdsTextOrTitleOrLength).toBe(false)
    expect(log.readableByThePersonWhoPicked).toBe(true)
    expect(log.theOwnerSeesCountsOnly).toBe(true)
  })
})

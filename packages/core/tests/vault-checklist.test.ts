import { describe, expect, it } from 'vitest'

import {
  CHECKLIST_LIMITS,
  CHECKLIST_ROW_CAP,
  checkOff,
  checklistLimits,
  checklistTemplate,
  concurrentCheck,
  dueDate,
  encryptedChecklistExport,
  exportChecklist,
  progress,
  rowShape,
  secretRowShowsDots,
  sharedCheckNames,
  uncheck,
} from '../src/private-vault/checklist'

const MIN = 60 * 1000

const rows = [
  { text: 'wifi', checked: true, secret: true },
  { text: 'gate code', checked: false, secret: true },
  { text: 'bring the box', checked: false, secret: false },
]

describe('each row is its own field', () => {
  it('gives every row its own nonce and keeps the flag inside the ciphertext', () => {
    const shape = rowShape({ rows })
    expect(shape.ownNoncePerRow).toBe(true)
    expect(shape.flagInsideCiphertext).toBe(true)
    expect(shape.orderPartOfItem).toBe(true)
    expect(shape.rowCountVisible).toBe(true)
    expect(shape.allowed).toBe(true)
  })

  it('refuses more than five hundred rows', () => {
    expect(CHECKLIST_ROW_CAP).toBe(500)
    const tooMany = Array.from({ length: 501 }, () => ({
      text: 'x',
      checked: false,
      secret: false,
    }))
    expect(rowShape({ rows: tooMany }).allowed).toBe(false)
  })

  it('shows dots for a secret row until it is revealed', () => {
    expect(secretRowShowsDots({ revealed: false }).shows).toBe('dots')
    expect(secretRowShowsDots({ revealed: true }).shows).toBe('text')
  })
})

describe('checking off', () => {
  it('records a time rounded to the minute and never to the second', () => {
    const check = checkOff({ now: 10 * MIN + 37_000 })
    expect(check.checked).toBe(true)
    expect(check.timeRoundedToMinute).toBe(10 * MIN)
    expect(check.deviceRecorded).toBe(true)
    expect(check.exactToTheSecond).toBe(false)
  })

  it('keeps an uncheck as an edit in the version list and nothing else', () => {
    expect(uncheck()).toEqual({ keptAsEditInVersionList: true, keepsNoOtherTrace: true })
  })

  it('merges two devices checking at once by keeping the checked state', () => {
    expect(concurrentCheck({ deviceA: true, deviceB: false })).toEqual({
      checked: true,
      rule: 'checkedWins',
    })
    expect(concurrentCheck({ deviceA: false, deviceB: false }).checked).toBe(false)
  })
})

describe('a checklist used by several people', () => {
  it('hides the name unless the item allows it, and always shows it to the owner', () => {
    expect(sharedCheckNames({ allowNames: false, viewerIsOwner: false }).showsName).toBe(false)
    expect(sharedCheckNames({ allowNames: true, viewerIsOwner: false }).showsName).toBe(true)
    const owner = sharedCheckNames({ allowNames: false, viewerIsOwner: true })
    expect(owner.showsName).toBe(true)
    expect(owner.hiddenNameInPayload).toBe(false)
    expect(owner.removedMemberKeepsNameAsOfRemoval).toBe(true)
  })
})

describe('templates for steps', () => {
  it('holds no secret rows and asks for the value at use', () => {
    expect(checklistTemplate()).toEqual({
      isNormalItem: true,
      holdsNoSecretRows: true,
      asksValueAtUse: true,
      shareableWithoutVaultRights: true,
    })
  })
})

describe('due dates and progress', () => {
  it('keeps the due date inside and shows no reminder while locked', () => {
    const open = dueDate({ locked: false })
    expect(open.insideCiphertext).toBe(true)
    expect(open.reminderOnDevice).toBe(true)
    expect(open.showsReminder).toBe(true)
    expect(dueDate({ locked: true }).showsReminder).toBe(false)
  })

  it('counts progress after unlock and stores nothing', () => {
    expect(progress({ rows, locked: false })).toEqual({
      count: { done: 1, total: 3 },
      stored: false,
    })
    expect(progress({ rows, locked: true })).toEqual({ count: null, stored: false })
  })
})

describe('exporting a checklist', () => {
  it('drops secret values by default and keeps them only when included', () => {
    const plain = exportChecklist({ includeSecrets: false, rows })
    expect(plain.dropsSecretValues).toBe(true)
    expect(plain.exported[0]).toEqual({ text: 'wifi', checked: true, secretValue: null })
    const withSecrets = exportChecklist({ includeSecrets: true, rows })
    expect(withSecrets.exported[0].secretValue).toBe('wifi')
  })

  it('keeps an encrypted export inside and ships no key with it', () => {
    expect(encryptedChecklistExport()).toEqual({ keepsEverythingInside: true, hasKey: false })
  })
})

describe('what a checklist cannot promise', () => {
  it('states six limits', () => {
    expect(CHECKLIST_LIMITS).toHaveLength(6)
    expect(checklistLimits()).toEqual([...CHECKLIST_LIMITS])
    expect(CHECKLIST_LIMITS).toContain('aChecklistCannotHideItsRowCount')
    expect(CHECKLIST_LIMITS).toContain('aChecklistCannotProtectAnExportedFile')
  })
})

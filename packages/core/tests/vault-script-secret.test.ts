import { describe, expect, it } from 'vitest'

import {
  BULK_EXPORT_ACTIONS,
  COPY_HELP,
  COPY_HELP_KEYS,
  NOTE_VISIBILITY,
  SCRIPT_HANDOFF,
  SCRIPT_ROTATION_AGE_DAYS,
  SCRIPT_SECRET_CONFLICT_RULE,
  SCRIPT_SECRET_LEAK_PLACES,
  SCRIPT_SECRET_LIMITS,
  SERVICE_CREDENTIAL_FIELDS,
  SHAPE_RULES,
  acceptsServiceCredential,
  applyAge,
  applyRotation,
  attentionLine,
  canCopyOneItem,
  checkShape,
  consumerNote,
  contractorGrantEnded,
  hasBulkExport,
  initialScriptSecret,
  isRotationDue,
  leaverActivity,
  listLine,
  personLeft,
  requestBulkExport,
  rotationChecklist,
  rotationDueAt,
  rotationDueLine,
  shapeRule,
  shapeRuleHint,
  unlockOffer,
} from '../src/private-vault/script-secret'

const consumers = [
  { name: 'nightly-backup', host: 'ci-1.example.com' },
  { name: 'invoice-sync', host: 'worker-3.example.com' },
]

describe('script secret: no machine credential', () => {
  it('accepts no service credential field', () => {
    expect(acceptsServiceCredential([])).toBe(false)
    expect(acceptsServiceCredential(['itemId', 'value'])).toBe(false)
    for (const field of SERVICE_CREDENTIAL_FIELDS) {
      expect(acceptsServiceCredential([field])).toBe(true)
    }
  })

  it('keeps the person in the handoff', () => {
    expect(SCRIPT_HANDOFF.personUnlocksFirst).toBe(true)
    expect(SCRIPT_HANDOFF.scriptCannotUnlock).toBe(true)
    expect(SCRIPT_HANDOFF.copyPath).toBe('one_value_at_a_time')
  })

  it('offers no bulk export action', () => {
    expect(BULK_EXPORT_ACTIONS).toHaveLength(0)
    expect(hasBulkExport(['copyItem', 'reveal'])).toBe(false)
    const refusal = requestBulkExport()
    expect(refusal.allowed).toBe(false)
    expect(refusal.nextStep).toBe('copy_one_value')
    expect(canCopyOneItem('item-1')).toBe(true)
    expect(canCopyOneItem('  ')).toBe(false)
  })
})

describe('script secret: consumers', () => {
  it('names every consumer and host', () => {
    const result = consumerNote(consumers)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.note).toBe(
      'nightly-backup @ ci-1.example.com; invoice-sync @ worker-3.example.com',
    )
    for (const consumer of consumers) {
      expect(result.note).toContain(consumer.name)
      expect(result.note).toContain(consumer.host)
    }
  })

  it('refuses a note with no consumer, a missing host, or a duplicate', () => {
    expect(consumerNote([])).toEqual({ ok: false, error: 'no_consumers' })
    expect(consumerNote([{ name: '', host: 'h' }])).toEqual({ ok: false, error: 'missing_name' })
    expect(consumerNote([{ name: 'j', host: '  ' }])).toEqual({ ok: false, error: 'missing_host' })
    expect(consumerNote([consumers[0], consumers[0]])).toEqual({ ok: false, error: 'duplicate' })
  })

  it('shows the note first line in the list', () => {
    const note = `${'x'.repeat(200)}\nsecond line`
    expect(listLine(note).length).toBeLessThanOrEqual(120)
    expect(listLine(note).endsWith('...')).toBe(true)
    expect(listLine('one line')).toBe('one line')
  })
})

describe('script secret: rotation', () => {
  it('applies the group rotation age', () => {
    const state = { ...initialScriptSecret(consumers), lastRotatedAt: 0 }
    expect(rotationDueAt(state)).toBe(SCRIPT_ROTATION_AGE_DAYS * 86_400_000)
    expect(isRotationDue(applyAge(state, 1), 1)).toBe(false)
    const late = SCRIPT_ROTATION_AGE_DAYS * 86_400_000
    expect(isRotationDue(applyAge(state, late), late)).toBe(true)
  })

  it('marks a contractor grant end as a rotation due', () => {
    const state = { ...initialScriptSecret(consumers), contractorGrantEndsAt: 5000 }
    expect(contractorGrantEnded(state, 4999).dueReasons).toEqual([])
    const ended = contractorGrantEnded(state, 5000)
    expect(ended.dueReasons).toContain('contractor_grant_ended')
    expect(rotationDueLine(ended)?.params.consumers).toContain('nightly-backup')
  })

  it('marks a leaver as a rotation due and lists two activity lines', () => {
    const state = personLeft(initialScriptSecret(consumers), 'sam')
    expect(state.dueReasons).toContain('person_left')
    expect(state.formerConsumers).toContain('sam')
    expect(leaverActivity('sam')).toHaveLength(2)
    expect(leaverActivity('sam')[0].params.person).toBe('sam')
  })

  it('keeps the old value when a rotation fails and names the service', () => {
    const state = { ...initialScriptSecret(consumers), lastRotatedAt: 1000 }
    const result = applyRotation(state, { ok: false, service: 'acme-keys' })
    expect(result.keptOldValue).toBe(true)
    expect(result.state.lastRotatedAt).toBe(1000)
    expect(result.state.needsAttention).toBe(true)
    expect(result.line).toEqual({
      key: 'vault.scriptSecret.rotationFailed',
      params: { service: 'acme-keys' },
    })
    expect(attentionLine(result.state)).toEqual({ key: 'vault.scriptSecret.needsAttention' })
  })

  it('clears the mark only on a successful rotation', () => {
    const failed = applyRotation(initialScriptSecret(consumers), {
      ok: false,
      service: 'acme-keys',
    })
    expect(attentionLine(failed.state)).not.toBeNull()
    const done = applyRotation(failed.state, { ok: true, at: 9000 })
    expect(done.state.needsAttention).toBe(false)
    expect(done.state.dueReasons).toEqual([])
    expect(done.state.lastRotatedAt).toBe(9000)
    expect(attentionLine(done.state)).toBeNull()
  })

  it('hands the checklist to whoever rotates', () => {
    const state = personLeft(initialScriptSecret(consumers), 'sam')
    expect(rotationChecklist(state)).toHaveLength(2)
    expect(rotationChecklist(state)[1].host).toBe('worker-3.example.com')
  })
})

describe('script secret: shape rule', () => {
  it('refuses a short value and names the rule', () => {
    expect(checkShape('hex_32', 'abc')).toEqual({ ok: false, rule: 'hex_32', reason: 'too_short' })
    expect(checkShape('hex_32', 'a'.repeat(32))).toEqual({ ok: true })
  })

  it('refuses a long value and a character outside the set', () => {
    expect(checkShape('hex_32', 'a'.repeat(33))).toEqual({
      ok: false,
      rule: 'hex_32',
      reason: 'too_long',
    })
    expect(checkShape('hex_32', `${'a'.repeat(31)}Z`)).toEqual({
      ok: false,
      rule: 'hex_32',
      reason: 'bad_character',
    })
    expect(checkShape('nope', 'abc')).toEqual({ ok: false, rule: 'nope', reason: 'unknown_rule' })
  })

  it('offers only rules from the short list and shows the hint', () => {
    expect(SHAPE_RULES.length).toBeGreaterThan(0)
    expect(shapeRule('uuid')?.minLength).toBe(36)
    expect(shapeRule('free text')).toBeNull()
    expect(shapeRuleHint('jwt')).toEqual({
      key: 'vault.scriptSecret.shapeRule',
      params: { rule: 'jwt', min: 40, max: 4096 },
    })
    expect(shapeRuleHint('nope')).toBeNull()
  })
})

describe('script secret: copy, visibility and limits', () => {
  it('names the three places a secret is copied to', () => {
    expect(SCRIPT_SECRET_LEAK_PLACES).toEqual(['config_file', 'container_image', 'build_log'])
    expect(COPY_HELP.places).toBe(SCRIPT_SECRET_LEAK_PLACES)
    expect(COPY_HELP.hostStoreAlternative).toBe(true)
    expect(COPY_HELP.writesConfigFile).toBe(false)
    expect(COPY_HELP.registryReachable).toBe(false)
    expect(COPY_HELP.copyEventRecorded).toBe(true)
    for (const key of ['configFile', 'containerImage', 'buildLog']) {
      expect(COPY_HELP_KEYS.some((k) => k.endsWith(key))).toBe(true)
    }
  })

  it('keeps the note readable and the value behind the key', () => {
    expect(NOTE_VISIBILITY.readableWithoutUnlock).toBe(true)
    expect(NOTE_VISIBILITY.valueNeedsVaultKey).toBe(true)
    expect(NOTE_VISIBILITY.listShowsOneLine).toBe(true)
    expect(NOTE_VISIBILITY.encryptedWithItem).toBe(true)
    expect(unlockOffer()).toEqual({ key: 'vault.scriptSecret.unlockToRead' })
  })

  it('states the seven limits and resolves a conflict for security', () => {
    expect(SCRIPT_SECRET_LIMITS).toHaveLength(7)
    expect(new Set(SCRIPT_SECRET_LIMITS).size).toBe(7)
    expect(SCRIPT_SECRET_CONFLICT_RULE.resolvesFor).toBe('security')
    expect(SCRIPT_SECRET_CONFLICT_RULE.recordedAs).toBe('decision')
  })
})

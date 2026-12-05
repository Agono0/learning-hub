import { describe, expect, it } from 'vitest'
import {
  YOUNG_MODE_MEMBER_FIELDS,
  canSwitchYoungMode,
  hasBirthDateField,
  turnOnYoungMode,
} from '../src/young/mode'

const off = { youngMode: false, supervisorId: null }

describe('young members mode switch (COL-900)', () => {
  it('only an owner may switch the mode', () => {
    expect(canSwitchYoungMode('owner')).toBe(true)
    expect(canSwitchYoungMode('editor')).toBe(false)
    expect(canSwitchYoungMode('member')).toBe(false)
  })

  it('refuses a non-owner actor', () => {
    const r = turnOnYoungMode({
      actorRole: 'editor', supervisorId: 'u1', supervisorRole: 'owner', confirmed: true, current: off,
    })
    expect(r).toEqual({ ok: false, reason: 'owner_only' })
  })

  it('requires the named supervisor to be an owner', () => {
    const r = turnOnYoungMode({
      actorRole: 'owner', supervisorId: 'u2', supervisorRole: 'editor', confirmed: true, current: off,
    })
    expect(r).toEqual({ ok: false, reason: 'supervisor_must_be_owner' })
  })

  it('requires the confirm step', () => {
    const r = turnOnYoungMode({
      actorRole: 'owner', supervisorId: 'u1', supervisorRole: 'owner', confirmed: false, current: off,
    })
    expect(r).toEqual({ ok: false, reason: 'confirm_required' })
  })

  it('turns the mode on with the supervisor when all checks pass', () => {
    const r = turnOnYoungMode({
      actorRole: 'owner', supervisorId: 'u1', supervisorRole: 'owner', confirmed: true, current: off,
    })
    expect(r).toEqual({ ok: true, next: { youngMode: true, supervisorId: 'u1' } })
  })

  it('collects no birth date: the member field list has no birth-date field', () => {
    expect(hasBirthDateField(YOUNG_MODE_MEMBER_FIELDS)).toBe(false)
    expect(hasBirthDateField(['displayName', 'dateOfBirth'])).toBe(true)
  })
})

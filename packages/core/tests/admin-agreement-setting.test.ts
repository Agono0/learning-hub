/**
 * The `admin.agreement` workspace setting (spec 15.09 DPA-001 and DPA-002).
 *
 * What this proves: the registry's default is a valid "nothing accepted yet" record, a version
 * that does not exist is refused, a version 0 record cannot carry an acceptance, and an unknown
 * field is refused rather than stored - the record is what the signed copy renders, so a typo
 * must not become a silent default.
 */
import { describe, expect, it } from 'vitest'
import { workspaceSettingDef } from '../src/workspace/settings'
import { AGREEMENT_LATEST_VERSION } from '../src/admin/agreements'

const def = workspaceSettingDef('admin.agreement')
// `validate` is optional on the definition type; this setting is required to carry one, because the
// whole point of the record is that a malformed one is refused rather than stored.
if (!def?.validate) throw new Error('the admin.agreement setting must declare a validate function')
const validate = def.validate
const check = (value: unknown) => validate(value)

describe('admin.agreement setting', () => {
  it('accepts its own default', () => {
    expect(check(def.default)).toBeNull()
  })

  it('accepts a recorded acceptance of a real version', () => {
    expect(
      check({
        version: AGREEMENT_LATEST_VERSION,
        acceptedAt: '2026-01-02T03:04:05.000Z',
        acceptedBy: 'member-1',
        acceptedByName: 'Sam Rivera',
      }),
    ).toBeNull()
  })

  it('refuses a version that does not exist', () => {
    const reason = check({
      version: 99,
      acceptedAt: '2026-01-02T03:04:05.000Z',
      acceptedBy: 'member-1',
      acceptedByName: 'Sam Rivera',
    })
    expect(reason).toContain('version must be one of')
  })

  it('refuses an acceptance on the empty record', () => {
    expect(
      check({
        version: 0,
        acceptedAt: '2026-01-02T03:04:05.000Z',
        acceptedBy: 'member-1',
        acceptedByName: 'Sam Rivera',
      }),
    ).toContain('acceptedAt must be null')
  })

  it('refuses an acceptance with no name to render', () => {
    expect(
      check({
        version: AGREEMENT_LATEST_VERSION,
        acceptedAt: '2026-01-02T03:04:05.000Z',
        acceptedBy: 'member-1',
        acceptedByName: '   ',
      }),
    ).toContain('acceptedByName')
  })

  it('refuses an unknown field', () => {
    expect(
      check({
        version: 0,
        acceptedAt: null,
        acceptedBy: null,
        acceptedByName: null,
        acceptedBySomebody: 'x',
      }),
    ).toContain('acceptedBySomebody')
  })
})

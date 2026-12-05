/**
 * The accepted state of a plan invite promises nothing the screen cannot do (#2569).
 *
 * The done copy said "You can open the shared page now", but the accept screen shows no link and
 * the accept route returns only { ok, state }: the shared page opens by the share's token, which
 * the invitee is not given here. A link would mean returning that token, which is a credential
 * decision and not a copy fix. So the copy says what happened and nothing more. Fails on the old
 * strings (code reading; never executed locally).
 */
import { describe, expect, it } from 'vitest'
import { ar } from '../src/i18n/catalogs/lanes/s6j-product-areas.ar'
import { en } from '../src/i18n/catalogs/lanes/s6j-product-areas'

describe('planShare.accept.done', () => {
  it('does not promise an open link in English', () => {
    expect(en['planShare.accept.done']).toBe('Accepted.')
  })
  it('does not promise an open link in Arabic', () => {
    expect(ar['planShare.accept.done']).toBe('تم القبول.')
  })
})

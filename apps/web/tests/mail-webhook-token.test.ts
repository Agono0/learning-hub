/**
 * The mail webhook token (MLG-001 rule 2): the one secret that lets the mail system report what
 * happened to an invitation's mail, and the three ways it is documented, checked and covered.
 *
 * The route's behaviour with a good token and with none is proved in invite-mail-api.test.ts. This
 * file owns the other half: a value that is present but unusable. It used to be indistinguishable
 * from no value at all, so the route answered 503 and the owner's invitations sat at "sending" with
 * nothing naming the variable; now the boot hook refuses with a sentence that does.
 */
import { afterEach, describe, expect, it } from 'vitest'
import {
  MAIL_WEBHOOK_TOKEN_ENV,
  MAIL_WEBHOOK_TOKEN_HEADER,
  MAIL_WEBHOOK_TOKEN_MIN_LENGTH,
  mailWebhookTokenProblem,
} from '@learning-hub/core/admin/invite-mail'

const GOOD = 'a-mail-webhook-token-16'

const savedRuntime = process.env.NEXT_RUNTIME
const savedToken = process.env[MAIL_WEBHOOK_TOKEN_ENV]

afterEach(() => {
  if (savedRuntime === undefined) delete process.env.NEXT_RUNTIME
  else process.env.NEXT_RUNTIME = savedRuntime
  if (savedToken === undefined) delete process.env[MAIL_WEBHOOK_TOKEN_ENV]
  else process.env[MAIL_WEBHOOK_TOKEN_ENV] = savedToken
})

describe('mailWebhookTokenProblem', () => {
  it('accepts an unset variable: no mail events is a supported state', () => {
    expect(mailWebhookTokenProblem(undefined)).toBeNull()
  })

  it('accepts a token at or above the floor', () => {
    expect(mailWebhookTokenProblem(GOOD)).toBeNull()
    expect(mailWebhookTokenProblem('x'.repeat(MAIL_WEBHOOK_TOKEN_MIN_LENGTH))).toBeNull()
  })

  it('names the variable and the way out of an empty value', () => {
    const empty = mailWebhookTokenProblem('')
    expect(empty).toContain(MAIL_WEBHOOK_TOKEN_ENV)
    expect(empty).toContain('empty')
    expect(empty).toContain(MAIL_WEBHOOK_TOKEN_HEADER)
    expect(mailWebhookTokenProblem('   ')).toBe(empty)
  })

  it('refuses a padded value, which would never match a delivery', () => {
    for (const padded of [
      ' tok-value-long-enough ',
      '\ttok-value-long-enough',
      'tok-value-long-enough\n',
    ])
      expect(mailWebhookTokenProblem(padded)).toContain('whitespace')
  })

  it('states the floor and the length it was given', () => {
    const short = mailWebhookTokenProblem('short-token')
    expect(short).toContain(MAIL_WEBHOOK_TOKEN_ENV)
    expect(short).toContain('11 characters')
    expect(short).toContain(String(MAIL_WEBHOOK_TOKEN_MIN_LENGTH))
  })
})

describe('boot', () => {
  it('refuses to boot on an unusable token, naming the variable', async () => {
    process.env.NEXT_RUNTIME = 'nodejs'
    process.env[MAIL_WEBHOOK_TOKEN_ENV] = '  '
    const { register } = await import('@/instrumentation')
    await expect(register()).rejects.toThrow(MAIL_WEBHOOK_TOKEN_ENV)
  })

  it('boots with the variable unset and with a usable token', async () => {
    process.env.NEXT_RUNTIME = 'nodejs'
    delete process.env[MAIL_WEBHOOK_TOKEN_ENV]
    const { register } = await import('@/instrumentation')
    await expect(register()).resolves.toBeUndefined()
    process.env[MAIL_WEBHOOK_TOKEN_ENV] = GOOD
    await expect(register()).resolves.toBeUndefined()
  })
})

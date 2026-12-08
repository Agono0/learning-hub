/**
 * The mail provider adapter (#3808).
 *
 * The tree has no mail library, so what a provider integration can get wrong quietly is the request
 * it sends and the answer it calls delivered. These cases pin both: the body a provider receives, the
 * bearer token, that nothing is built when the environment is incomplete, and that a rejected message
 * throws instead of being reported as sent.
 */
import { describe, expect, it, vi } from 'vitest'
import {
  createPinnedMailTransport,
  mailConfigProblem,
  mailConfigured,
  MAIL_FROM_ENV,
  MAIL_KEY_ENV,
  MAIL_URL_ENV,
} from '../src/node/mail-post'

const ENV = {
  [MAIL_URL_ENV]: 'https://mail.example.test/send',
  [MAIL_KEY_ENV]: 'key-123',
  [MAIL_FROM_ENV]: 'hub@example.test',
}

const MESSAGE = {
  to: 'owner@example.test',
  subject: 'Your account is scheduled',
  text: 'body\n\n/x',
}

describe('the mail configuration', () => {
  it('names every missing variable rather than failing on the first', () => {
    expect(mailConfigProblem({})).toBe(
      `mail is not configured on this host: set ${MAIL_URL_ENV}, ${MAIL_KEY_ENV}, ${MAIL_FROM_ENV} to send the deletion notices by mail`,
    )
    expect(mailConfigProblem({ [MAIL_URL_ENV]: 'https://mail.example.test/send' })).toContain(
      `${MAIL_KEY_ENV}, ${MAIL_FROM_ENV}`,
    )
    expect(mailConfigProblem(ENV)).toBeNull()
    expect(mailConfigured(ENV)).toBe(true)
  })

  it('treats a blank variable as missing, because a blank one cannot send', () => {
    expect(mailConfigProblem({ ...ENV, [MAIL_KEY_ENV]: '   ' })).toContain(MAIL_KEY_ENV)
  })

  it('builds no transport at all when the environment configures none', () => {
    expect(createPinnedMailTransport({})).toBeNull()
  })
})

describe('the pinned mail transport', () => {
  it('posts the message to the configured endpoint with the bearer token', async () => {
    const post = vi.fn(async () => new Response('{}', { status: 200 }))
    const transport = createPinnedMailTransport(ENV, { post })
    await expect(transport?.send(MESSAGE)).resolves.toEqual({ status: 200 })

    const [url, init] = post.mock.calls[0] ?? []
    expect(url).toBe('https://mail.example.test/send')
    expect(init?.method).toBe('POST')
    expect((init?.headers as Record<string, string>).authorization).toBe('Bearer key-123')
    expect((init?.headers as Record<string, string>)['content-type']).toBe('application/json')
    expect(JSON.parse(String(init?.body))).toEqual({
      from: 'hub@example.test',
      to: 'owner@example.test',
      subject: 'Your account is scheduled',
      text: 'body\n\n/x',
    })
    // Redirects are never followed: a 3xx is the caller's problem, not a second request.
    expect(init?.redirect).toBe('manual')
  })

  it('throws when the provider rejects the message, so the claim is not spent', async () => {
    const transport = createPinnedMailTransport(ENV, {
      post: async () => new Response('nope', { status: 500 }),
    })
    await expect(transport?.send(MESSAGE)).rejects.toThrow(/answered 500/)
  })

  it('lets a network failure through as a failure to deliver', async () => {
    const transport = createPinnedMailTransport(ENV, {
      post: async () => {
        throw new Error('connect ECONNREFUSED')
      },
    })
    await expect(transport?.send(MESSAGE)).rejects.toThrow(/ECONNREFUSED/)
  })
})

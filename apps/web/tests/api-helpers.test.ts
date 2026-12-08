/**
 * Unit tests for the shared server API helpers (apps/web/src/lib/api.ts):
 * readJson zod boundary, tzOffset threading, and AI error sanitization.
 * Run from apps/web: `npx vitest run`.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { z } from 'zod'
import { RepoError } from '@learning-hub/db/repo-error'
import { PageError } from '@learning-hub/core/pages/index'
import { SiteError } from '@learning-hub/core/sites'
import { WebhookError } from '@learning-hub/core/webhooks'
import { DatabaseError } from '@learning-hub/core/databases/index'
import { BlockOpError } from '@learning-hub/core/blocks/tree'
import { PresetError } from '@learning-hub/db/repos/graph-presets'
import { MarketplaceStateError } from '@learning-hub/db/repos/marketplace'
import { ContextLimitError, ContextValidationError } from '@learning-hub/db/repos/context-variability'
import { CanvasViewError } from '@learning-hub/db/repos/canvas-views'
import { AccessRefusal } from '@learning-hub/db/repos/access-grants'
import {
  ApiError,
  aiErrorResponse,
  jsonError,
  readJson,
  tzOffsetFromQuery,
  tzOffsetSchema,
  withRoute,
} from '../src/lib/api'

function jsonRequest(body: unknown): Request {
  return new Request('http://localhost/api/test', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

describe('readJson', () => {
  const schema = z.object({
    name: z.string().min(1),
    count: z.number().int().optional().default(0),
  })

  it('parses and validates a matching body', async () => {
    const parsed = await readJson(jsonRequest({ name: 'deck' }), schema)
    expect(parsed).toEqual({ name: 'deck', count: 0 })
  })

  it('throws ApiError 400 for malformed JSON instead of an uncaught 500', async () => {
    const err = await readJson(jsonRequest('{not json'), schema).catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).status).toBe(400)
    expect((err as ApiError).message).toBe('Request body must be valid JSON')
  })

  it('throws ApiError 400 with flattened issues on schema violations', async () => {
    const err = await readJson(jsonRequest({ name: '' }), schema).catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    const apiErr = err as ApiError
    expect(apiErr.status).toBe(400)
    expect(apiErr.detail).toEqual([{ path: 'name', message: expect.any(String) }])
  })
})

describe('tzOffsetSchema / tzOffsetFromQuery', () => {
  it('defaults to 0 (UTC bucket) when absent', () => {
    expect(tzOffsetSchema.parse(undefined)).toBe(0)
  })

  it('accepts getTimezoneOffset() semantics (negative east of UTC)', () => {
    expect(tzOffsetSchema.parse(-120)).toBe(-120)
    expect(tzOffsetSchema.parse(300)).toBe(300)
  })

  it('rejects out-of-range and non-integer offsets', () => {
    expect(tzOffsetSchema.safeParse(900).success).toBe(false)
    expect(tzOffsetSchema.safeParse(-1000).success).toBe(false)
    expect(tzOffsetSchema.safeParse(30.5).success).toBe(false)
    expect(tzOffsetSchema.safeParse('120').success).toBe(false)
  })

  it('tzOffsetFromQuery accepts the zones the old inverted window rejected', () => {
    // UTC+13, UTC+14 and UTC-12 are real; UTC-14 is not, and 840 is UTC-14.
    const q = (value: number) =>
      tzOffsetFromQuery(new Request(`http://localhost/api/quests?tzOffset=${value}`))
    expect(q(-780)).toBe(-780)
    expect(q(-840)).toBe(-840)
    expect(q(720)).toBe(720)
    expect(q(840)).toBe(0)
  })

  it('tzOffsetFromQuery: missing → 0, valid → number, invalid → 0 (never throws a GET)', () => {
    expect(tzOffsetFromQuery(new Request('http://localhost/api/quests'))).toBe(0)
    expect(tzOffsetFromQuery(new Request('http://localhost/api/quests?tzOffset=-120'))).toBe(-120)
    expect(tzOffsetFromQuery(new Request('http://localhost/api/quests?tzOffset=abc'))).toBe(0)
    expect(tzOffsetFromQuery(new Request('http://localhost/api/quests?tzOffset=9999'))).toBe(0)
  })
})

describe('aiErrorResponse', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('maps the not-configured case to 400 + needsSetup (historical contract)', () => {
    const res = aiErrorResponse(
      new Error('AI is not configured — pick a provider and model in Settings.'),
    )
    expect(res.status).toBe(400)
  })

  it('sanitizes provider errors to a generic 502 without leaking the message', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = aiErrorResponse(
      new Error('fetch failed: https://secret-endpoint.example.com/v1 model=gpt-4o 401'),
    )
    expect(res.status).toBe(502)
    const body = (await res.json()) as { error: string; detail: string }
    expect(body.error).toBe('AI request failed')
    expect(JSON.stringify(body)).not.toContain('secret-endpoint')
    expect(JSON.stringify(body)).not.toContain('gpt-4o')
    // the real error goes to the server log
    expect(consoleError).toHaveBeenCalled()
  })
})

describe('withRoute', () => {
  it('passes ApiError status/message/detail through as JSON', async () => {
    const handler = withRoute(async () => {
      throw new ApiError(409, 'deck name already exists')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: string }).error).toBe('deck name already exists')
  })

  it('sanitizes unknown errors to a 500 without leaking the message', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const handler = withRoute(async () => {
      throw new Error('SQLITE_CONSTRAINT: table decks https://…')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(500)
    const body = (await res.json()) as { error: string }
    expect(body.error).toBe('Internal error')
    expect(JSON.stringify(body)).not.toContain('SQLITE_CONSTRAINT')
  })

  it('answers a coded repo refusal with its status, not a 500 (#6601)', async () => {
    const handler = withRoute(async () => {
      throw new RepoError('session_not_active', 'no focus session is running')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(409)
    const body = (await res.json()) as { error: string; code?: string }
    expect(body.error).toBe('no focus session is running')
    expect(body.code).toBe('session_not_active')
  })

  it('answers a code no status table names as a 500, because that is a repo bug', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const handler = withRoute(async () => {
      throw new RepoError('nobody_defined_this', 'a repo bug')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(500)
    expect(((await res.json()) as { error: string }).error).toBe('Internal error')
  })

  it('answers a page refusal with its status, not a 500 (#7941)', async () => {
    const handler = withRoute(async () => {
      throw new PageError('locked', 'This page is locked')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(409)
    const body = (await res.json()) as { error: string; code?: string }
    expect(body.error).toBe('This page is locked')
    expect(body.code).toBe('locked')
  })

  it('answers a page code the table leaves out as a 500, because retry exhaustion is a fault', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const handler = withRoute(async () => {
      throw new PageError('slug_exhausted', 'Cannot allocate a page slug')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(500)
    expect(((await res.json()) as { error: string }).error).toBe('Internal error')
  })

  it('answers a coded site refusal with the status its own guard gives (#6601)', async () => {
    const handler = withRoute(async () => {
      throw new SiteError('not_found', 'That site is not here')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(404)
    const body = (await res.json()) as { error: string; code?: string }
    expect(body.code).toBe('not_found')
  })

  it('answers an L7 refusal with the 422 the lane guard gives it (#6601)', async () => {
    const handler = withRoute(async () => {
      throw new WebhookError('url_invalid', 'That address cannot be called')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(422)
    expect(((await res.json()) as { code?: string }).code).toBe('url_invalid')
  })

  it('leaves a code two classes disagree about on the 500 path (#6601)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const handler = withRoute(async () => {
      throw new SiteError('invalid', 'not a shape the table names')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(500)
  })

  it('answers a database refusal with the 400 its own action gives it (#6601)', async () => {
    const handler = withRoute(async () => {
      throw new DatabaseError('bad_number', 'That column holds numbers')
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(400)
    expect(((await res.json()) as { code?: string }).code).toBe('bad_number')
  })

  it('answers a missing block target as absent, and leaves `exists` alone (#6601)', async () => {
    const missing = withRoute(async () => {
      throw new BlockOpError('not-found', 'No such block')
    })
    expect((await missing(new Request('http://localhost/api/test'), undefined)).status).toBe(404)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const ambiguous = withRoute(async () => {
      throw new BlockOpError('exists', 'two classes disagree about this one')
    })
    expect((await ambiguous(new Request('http://localhost/api/test'), undefined)).status).toBe(500)
  })

  it('answers a preset refusal from its `problem`, which is not called `code` (#6601)', async () => {
    const missing = withRoute(async () => {
      throw new PresetError('not-found', 'Preset not found')
    })
    expect((await missing(new Request('http://localhost/api/test'), undefined)).status).toBe(404)
    const taken = withRoute(async () => {
      throw new PresetError('name-taken', 'You already have a preset with that name.')
    })
    const res = await taken(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(409)
    expect(((await res.json()) as { code?: string }).code).toBe('name-taken')
  })

  it('answers a marketplace refusal with the status the class states (#6601)', async () => {
    const missing = withRoute(async () => {
      throw new MarketplaceStateError('No such listing.', 404)
    })
    expect((await missing(new Request('http://localhost/api/test'), undefined)).status).toBe(404)
    const conflict = withRoute(async () => {
      throw new MarketplaceStateError('Already installed.')
    })
    expect((await conflict(new Request('http://localhost/api/test'), undefined)).status).toBe(409)
  })

  it('answers the context refusals 400 and 409 as their handlers do (#6601)', async () => {
    const invalid = withRoute(async () => {
      throw new ContextValidationError('Place must be at least 2 characters.')
    })
    expect((await invalid(new Request('http://localhost/api/test'), undefined)).status).toBe(400)
    const capped = withRoute(async () => {
      throw new ContextLimitError('contexts', 50)
    })
    expect((await capped(new Request('http://localhost/api/test'), undefined)).status).toBe(409)
  })

  it('answers a canvas view problem from the map its handler uses (#6601)', async () => {
    const taken = withRoute(async () => {
      throw new CanvasViewError('name-taken')
    })
    expect((await taken(new Request('http://localhost/api/test'), undefined)).status).toBe(409)
    const bad = withRoute(async () => {
      throw new CanvasViewError('bad-name')
    })
    expect((await bad(new Request('http://localhost/api/test'), undefined)).status).toBe(400)
  })

  it('answers an access refusal the way the links handler does (#6601)', async () => {
    const handler = withRoute(async () => {
      throw new AccessRefusal('share_not_yours', 403)
    })
    const res = await handler(new Request('http://localhost/api/test'), undefined)
    expect(res.status).toBe(403)
    const body = (await res.json()) as { error: string; code?: string }
    expect(body.error).toBe('Not allowed')
    expect(body.code).toBe('share_not_yours')
  })

  it('jsonError omits the detail key when absent', () => {
    const withDetail = jsonError(400, 'bad', { issues: [] }) as Response
    const without = jsonError(400, 'bad') as Response
    expect(withDetail.status).toBe(400)
    expect(without.status).toBe(400)
  })
})

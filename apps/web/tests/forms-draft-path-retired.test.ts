import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * A draft token is a bearer credential (FFM-004): whoever holds it resumes the
 * draft. It travels in a request body, never in a URL, because a path segment
 * reaches access logs, proxy and CDN logs and the referrer header of whatever
 * the page loads next. The path-segment read was retired for that reason, and
 * these fail if it comes back in the app router, the native hub registry or the
 * access fixture. The read itself, and that it is still bound to its form, is
 * proved against a real database in `forms-api.test.ts`.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

describe('/api/forms/draft/[token] is retired', () => {
  it('has no route file and no handler file', () => {
    for (const dir of ['app/api/forms/draft/[token]', 'src/server/handlers/forms/draft/[token]']) {
      expect(existsSync(join(WEB, dir)), dir).toBe(false)
    }
  })

  it('is not in the handlers registry, so the native hub answers it as an unknown route', () => {
    expect(read('src/hub/handlers-registry.ts')).not.toMatch(/forms\/draft\/\[token\]/)
  })

  it('is neither a public route nor an access-fixture entry', () => {
    expect(read('../../packages/core/src/permissions/guard.ts')).not.toMatch(
      /api\/forms\/draft\/\[token\]/,
    )
    expect(read('tests/fixtures/undeclared-routes.json')).not.toMatch(
      /api\/forms\/draft\/\[token\]/,
    )
  })

  it('reads the token from the body only, never from the URL', () => {
    const handler = read('src/server/handlers/forms/draft/route.ts')
    expect(handler).toMatch(/bodySchema/)
    expect(handler).not.toMatch(/req\.url|tokenParam|searchParams|pathname/)
  })
})

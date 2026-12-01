/** Every method of every collab route calls requirePrincipal as its first statement (spec 09). */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const DIR = join(__dirname, '../src/server/handlers/collab')

function routeFiles(dir = DIR): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return routeFiles(path)
    return entry.name === 'route.ts' ? [path] : []
  })
}

describe('collab routes guard', () => {
  it('has the presence route', () => {
    expect(routeFiles().some((p) => p.includes('presence'))).toBe(true)
  })

  it('opens every exported method with requirePrincipal', () => {
    for (const path of routeFiles()) {
      const source = readFileSync(path, 'utf8')
      const methods = [
        ...source.matchAll(
          /export const (GET|POST|PUT|PATCH|DELETE) = withRoute\(async \([^)]*\) => \{\n(.*)\n/g,
        ),
      ]
      const exported = source.match(/export const (GET|POST|PUT|PATCH|DELETE)\b/g) ?? []
      expect(methods.length, path).toBe(exported.length)
      for (const m of methods) {
        expect(m[2], `${path} ${m[1]}`).toMatch(/^\s*const principal = requirePrincipal\(req/)
      }
    }
  })

  it('never reads a user id from the request', () => {
    for (const path of routeFiles()) {
      expect(readFileSync(path, 'utf8')).not.toMatch(/body\.userId|query\.userId/)
    }
  })
})

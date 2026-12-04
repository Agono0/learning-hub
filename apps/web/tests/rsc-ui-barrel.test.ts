/**
 * The `@/ui` barrel is imported by Server Component pages (for example app/settings/account/page.tsx),
 * so every module reachable from it must either carry 'use client' or be free of React client APIs.
 * Turbopack rejects the build otherwise ("importing a module that depends on useState into a React
 * Server Component module"), in the Node build and in the static export alike, because both share the
 * same app/ pages.
 *
 * This walks the static import graph from the barrel and stops at 'use client' modules, which are the
 * client boundary.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, normalize, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB_ROOT = resolve(__dirname, '..')
const CLIENT_API =
  /\b(useState|useReducer|useEffect|useLayoutEffect|useRef|useContext|createContext|useSyncExternalStore|useTransition|useId)\b/
const IMPORT = /(?:import|export)\s[^;]*?from\s*'([^']+)'|import\s*'([^']+)'/g
const USE_CLIENT = /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/

function resolveSpec(from: string, spec: string): string | null {
  let base: string
  if (spec.startsWith('@/')) base = join(WEB_ROOT, 'src', spec.slice(2))
  else if (spec.startsWith('.')) base = normalize(join(dirname(from), spec))
  else return null
  for (const c of [`${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')]) {
    if (existsSync(c)) return c
  }
  return null
}

function serverReachableClientApiModules(entry: string): string[] {
  const seen = new Set<string>()
  const bad: string[] = []
  const stack = [entry]
  while (stack.length > 0) {
    const file = stack.pop() as string
    if (seen.has(file)) continue
    seen.add(file)
    const text = readFileSync(file, 'utf8')
    if (USE_CLIENT.test(text)) continue
    if (file !== entry && CLIENT_API.test(text)) bad.push(file.slice(WEB_ROOT.length + 1))
    for (const m of text.matchAll(IMPORT)) {
      const target = resolveSpec(file, (m[1] ?? m[2]) as string)
      if (target) stack.push(target)
    }
  }
  return bad.sort()
}

describe('@/ui barrel is safe to import from a Server Component', () => {
  it("has no module that uses React client APIs without 'use client'", () => {
    expect(serverReachableClientApiModules(join(WEB_ROOT, 'src/ui/index.ts'))).toEqual([])
  })
})

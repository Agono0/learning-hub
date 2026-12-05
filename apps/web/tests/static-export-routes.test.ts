/**
 * Static-export guard: the native apps ship a static export (next.config.ts,
 * LEARNING_HUB_TARGET=tauri), which cannot pre-render route segments whose values only exist at
 * runtime. Every dynamic `[param]` page under `app/` must therefore be pre-renderable, and a
 * screen whose value is created at runtime belongs on a flat route with the value in the query
 * (see src/lib/use-id-param.ts).
 *
 * Pre-renderable means `generateStaticParams` exported from the page or from a layout above it in
 * the same segment tree. A client page cannot carry the export itself: Next rejects
 * `generateStaticParams` from a `'use client'` module as a route segment config, which is why the
 * thin server page files beside a client reader exist.
 *
 * The last block pins the three screens that moved off a dynamic segment. The flat route has to
 * exist and read its value from the query, the old shape has to still redirect there on the web
 * target, and no rule may catch its own destination: that is what keeps a link already handed out
 * working, so it is checked rather than trusted.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import nextConfig from '../next.config'

const WEB_ROOT = resolve(__dirname, '..')
const APP_DIR = join(WEB_ROOT, 'app')

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/^page\.(t|j)sx?$/.test(entry)) out.push(full)
  }
  return out
}

const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), 'utf8')

/** generateStaticParams in the page itself, or in a layout above it inside `app/`. */
function isPreRenderable(pageFile: string): boolean {
  if (readFileSync(pageFile, 'utf8').includes('generateStaticParams')) return true
  let dir = dirname(pageFile)
  while (dir.startsWith(APP_DIR)) {
    const layout = join(dir, 'layout.tsx')
    if (existsSync(layout) && readFileSync(layout, 'utf8').includes('generateStaticParams')) {
      return true
    }
    if (dir === APP_DIR) break
    dir = dirname(dir)
  }
  return false
}

/**
 * A matcher for the redirect sources this config uses, not a second router: literal segments and
 * one `:param` with an optional custom pattern. It exists so the loop guard can be checked without
 * starting a server. The three patterns were also compiled by a real `next build` in a scratch app
 * and matched the same way there: /invite/abc123 matches with the token captured, /invite/detail
 * and /invite/detail/ do not.
 */
/** Split on '/' outside a parameter pattern, so `(?!detail(?:/|$))` stays in one piece. */
function segments(source: string): string[] {
  const out: string[] = []
  let depth = 0
  let current = ''
  for (const char of source) {
    if (char === '(') depth += 1
    else if (char === ')') depth -= 1
    if (char === '/' && depth === 0) {
      out.push(current)
      current = ''
    } else {
      current += char
    }
  }
  out.push(current)
  return out
}

function matcher(source: string): (path: string) => boolean {
  const pattern = segments(source)
    .map((segment) => {
      const param = /^:([A-Za-z0-9_]+)(?:\((.*)\))?$/.exec(segment)
      if (!param) return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      return `(${param[2] ?? '[^/]+'})`
    })
    .join('/')
  const compiled = new RegExp(`^${pattern}/?$`)
  return (path: string) => compiled.test(path)
}

describe('static-export route guard', () => {
  it('has no dynamic [param] page the export cannot pre-render', () => {
    const offenders = walk(APP_DIR)
      .filter((f) => /[\\/]\[[^\]]+\][\\/]/.test(relative(APP_DIR, f)))
      .filter((f) => !isPreRenderable(f))
      .map((f) => relative(WEB_ROOT, f))
    expect(offenders).toEqual([])
  })

  it('serves channel detail from the flat /shared/detail route and links to it', () => {
    expect(existsSync(join(APP_DIR, 'shared', 'detail', 'page.tsx'))).toBe(true)
    const panel = readFileSync(join(WEB_ROOT, 'src/components/ShareChannelsPanel.tsx'), 'utf8')
    expect(panel).toContain('/shared/detail?channelId=${encodeURIComponent(')
    expect(panel).not.toMatch(/\/shared\/\$\{/)
  })
})

/** The screens whose value is created at runtime: flat route, query parameter, old shape gone. */
const MOVED = [
  { flat: 'app/invite/detail/page.tsx', old: 'app/invite/[token]/page.tsx', query: "get('token')" },
  {
    flat: 'app/courses/shared/detail/page.tsx',
    old: 'app/courses/shared/[token]/page.tsx',
    query: "get('token')",
  },
  {
    flat: 'app/community/raid/detail/page.tsx',
    old: 'app/community/raid/[id]/page.tsx',
    query: "get('id')",
  },
]

describe('the screens whose value is created at runtime', () => {
  it('each has a flat route that reads its value from the query', () => {
    for (const { flat, old, query } of MOVED) {
      expect(existsSync(join(WEB_ROOT, flat)), flat).toBe(true)
      expect(read(flat), flat).toContain(query)
      expect(existsSync(join(WEB_ROOT, old)), `${old} must be gone`).toBe(false)
    }
  })

  it('keeps the old shape working on the web target', async () => {
    const rules = nextConfig.redirects ? await nextConfig.redirects() : []
    const expected = [
      { source: '/invite/:token', destination: '/invite/detail?token=:token' },
      { source: '/courses/shared/:token', destination: '/courses/shared/detail?token=:token' },
      { source: '/community/raid/:id', destination: '/community/raid/detail?id=:id' },
    ]
    for (const want of expected) {
      const rule = rules.find((r) => r.source.startsWith(want.source))
      expect(rule, `no redirect from ${want.source}`).toBeDefined()
      expect(rule!.destination).toBe(want.destination)
    }
  })

  it('redirects a real old address and never its own destination', async () => {
    const rules = nextConfig.redirects ? await nextConfig.redirects() : []
    expect(rules.length).toBeGreaterThanOrEqual(MOVED.length)
    for (const rule of rules) {
      const matches = matcher(rule.source)
      const destinationPath = rule.destination.split('?')[0]
      expect(matches(destinationPath), `${rule.source} catches its own destination`).toBe(false)
      expect(matches(`${destinationPath}/`), `${rule.source} catches its destination + slash`).toBe(
        false,
      )
      // A real old address still matches, so the rule is not inert.
      expect(matches(`${destinationPath.split('/').slice(0, -1).join('/')}/abc123`)).toBe(true)
    }
  })

  it('carries no redirects in the static export, where they cannot run', async () => {
    vi.resetModules()
    const before = process.env.LEARNING_HUB_TARGET
    process.env.LEARNING_HUB_TARGET = 'tauri'
    try {
      const tauri = (await import('../next.config')).default
      expect(tauri.output).toBe('export')
      expect(tauri.redirects).toBeUndefined()
    } finally {
      if (before === undefined) delete process.env.LEARNING_HUB_TARGET
      else process.env.LEARNING_HUB_TARGET = before
      vi.resetModules()
    }
  })
})

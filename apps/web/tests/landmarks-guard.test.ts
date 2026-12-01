import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) sources(full, out)
    else if (full.endsWith('.tsx')) out.push(full)
  }
  return out
}

const files = [...sources(join(WEB, 'app')), ...sources(join(WEB, 'src'))]
const rel = (f: string) => relative(WEB, f).split(sep).join('/')

/** Published forms (/f) render without the app shell, so their own main is the only one. */
const OWN_MAIN = new Set([
  'src/components/AppShell.tsx',
  'app/f/page.tsx',
  'src/components/forms/PublishedForm.tsx',
])

describe('landmarks (16.53 TRF-001)', () => {
  it('only the shell and the public form render a main element, so no page nests a second one', () => {
    const offenders = files
      .filter((f) => /<main[\s>]/.test(readFileSync(f, 'utf8')) && !OWN_MAIN.has(rel(f)))
      .map(rel)
    expect(offenders).toEqual([])
  })

  it('the shell has exactly one main and it is the skip target', () => {
    const shell = readFileSync(join(WEB, 'src/components/AppShell.tsx'), 'utf8')
    expect((shell.match(/<main[\s>]/g) ?? []).length).toBe(1)
    expect(shell).toMatch(/<main\s+id="main-content"/)
  })
})

describe('tab order (16.53 TRF-004)', () => {
  it('no element uses a positive tabIndex', () => {
    const offenders = files
      .filter((f) =>
        /tabIndex=\{\s*[1-9]|tabIndex=["'][1-9]|tabindex=["'][1-9]/.test(readFileSync(f, 'utf8')),
      )
      .map(rel)
    expect(offenders).toEqual([])
  })
})

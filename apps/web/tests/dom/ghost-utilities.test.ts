import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * shadcn utility names that resolve to nothing in this Tailwind v4 theme.
 *
 * `@theme inline` in `apps/web/app/globals.css` defines 73 `--color-*` tokens and none of them is
 * `--color-border`, `--color-surface`, `--color-panel`, `--color-card`, `--color-muted`,
 * `--color-accent`, `--color-primary`, `--color-foreground` or `--color-destructive`. Tailwind
 * emits no utility for a name that is not defined, so `border border-border` fell back to
 * `currentColor` (a text-dark hairline instead of the intended tint) and `bg-surface` painted
 * nothing at all: a field or card with a border and no fill, in both themes.
 *
 * 131 such sites were live: 21 `border-border`, 109 `bg-surface` and 1 `bg-panel`, across 24
 * files. They now use the tokens this theme actually has. This test keeps the vocabulary out.
 *
 * Not ghosts, so not listed: `border-border-subtle` (`--color-border-subtle` exists),
 * `bg-hub-accent-soft` and the rest of the `hub-*` family.
 */
const GHOSTS: Array<[string, RegExp]> = [
  ['border-border', /(?<![\w:/-])border-border(?![\w-])/],
  ['bg-surface', /(?<![\w:/-])bg-surface(?![\w-])/],
  ['bg-panel', /(?<![\w:/-])bg-panel(?![\w-])/],
  ['bg-card', /(?<![\w:/-])bg-card(?![\w-])/],
  ['bg-muted', /(?<![\w:/-])bg-muted(?![\w-])/],
  ['bg-secondary', /(?<![\w:/-])bg-secondary(?![\w-])/],
  ['bg-accent', /(?<![\w:/-])bg-accent(?![\w-])/],
  ['bg-destructive', /(?<![\w:/-])bg-destructive(?![\w-])/],
  ['text-primary', /(?<![\w:/-])text-primary(?![\w-])/],
  ['text-foreground', /(?<![\w:/-])text-foreground(?![\w-])/],
  ['text-muted-foreground', /(?<![\w:/-])text-muted-foreground(?![\w-])/],
  ['text-accent-foreground', /(?<![\w:/-])text-accent-foreground(?![\w-])/],
  ['text-destructive', /(?<![\w:/-])text-destructive(?![\w-])/],
  ['ring-ring', /(?<![\w:/-])ring-ring(?![\w-])/],
]

const WEB = path.join(import.meta.dirname, '../..')

function files(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...files(p))
    else if (entry.name.endsWith('.tsx')) out.push(p)
  }
  return out
}

describe('no utility from the shadcn vocabulary that this theme never defined', () => {
  it('the source carries none of the ghost classes', () => {
    const bad: string[] = []
    for (const file of [...files(path.join(WEB, 'src')), ...files(path.join(WEB, 'app'))]) {
      const rel = path.relative(WEB, file)
      fs.readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          for (const [name, rx] of GHOSTS) if (rx.test(line)) bad.push(`${rel}:${i + 1}: ${name}`)
        })
    }
    expect(bad).toEqual([])
  })
})

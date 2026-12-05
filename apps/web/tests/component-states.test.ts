import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Component state lock.
 *
 * States used to be per component and per variant: `.btn` and `.btn-ghost`
 * carried their own disabled opacity through a Tailwind utility, `.btn-secondary`
 * carried none, and the focus ring was two literals in one rule. A disabled
 * secondary button therefore looked enabled, and the ring could not be tuned
 * without editing the rule that draws it. The numbers now live in one token
 * block and every family reads them; this test keeps it that way.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const css = readFileSync(join(WEB, 'app/globals.css'), 'utf8')

describe('component states', () => {
  it('declares the state tokens once', () => {
    for (const token of [
      '--state-hover-lift',
      '--state-press-scale',
      '--focus-ring-width',
      '--focus-ring-offset',
    ]) {
      expect(css.match(new RegExp(`${token}:`, 'g'))?.length, `${token} is not declared once`).toBe(
        1,
      )
    }
  })

  it('draws the focus ring from the tokens', () => {
    const rule = /:where\(a, button[^{]*:focus-visible\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toContain('var(--focus-ring-width)')
    expect(rule).toContain('var(--focus-ring-offset)')
    expect(rule).toContain('var(--ac-text)')
  })

  it('every button family answers for disabled, including aria-disabled', () => {
    for (const family of ['.btn', '.btn-secondary', '.btn-ghost']) {
      expect(css).toContain(`${family}:disabled`)
      expect(css).toContain(`${family}[aria-disabled='true']`)
    }
    // Disabled is drawn with a filter over a solid fill, not by fading the control: opacity on the
    // whole button fades the label with it, and a white label on a half transparent indigo fill
    // measured under 2:1 - unreadable exactly when the label is the only thing saying why nothing
    // happens. So the rule keeps `opacity: 1` and dims with `filter`, and no token invites the fade
    // back.
    const disabledRule = /\.btn:disabled,[^{]*\{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(disabledRule).toContain('opacity: 1')
    expect(disabledRule).toMatch(/filter:\s*grayscale/)
    expect(disabledRule).toContain('pointer-events: none')
    expect(disabledRule).toContain('transform: none')
    const flatRule = /\.btn-secondary:disabled,[^{]*\{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(flatRule).toContain('opacity: 1')
    expect(flatRule).toContain('color: var(--text-secondary)')
    expect(flatRule).toContain('pointer-events: none')
    expect(css).not.toMatch(/--state-disabled-opacity\s*:/)
  })

  it('hover lift and press scale come from the tokens, not from literals', () => {
    expect(css).toContain('translateY(var(--state-hover-lift))')
    expect(css).not.toMatch(/\.btn:hover\s*\{[^}]*translateY\(-1px\)/)
  })
})

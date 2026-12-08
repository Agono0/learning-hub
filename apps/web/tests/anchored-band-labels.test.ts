/**
 * The anchored studio's maturity band names reach an Arabic reader as words, not as keys.
 *
 * The HUD painted `t(MATURITY_CONFIG[band].label)`, a dynamic call `gen-surface-catalogs`
 * cannot read, so the four `s54.anchored.band-*-label` keys never joined the surface's
 * subset and the Arabic page printed `s54.anchored.band-master-label` where the band name
 * belongs. The keys are now collected through a map bound to a KEY name; this pins that
 * they are in the committed subset and that their Arabic is Arabic.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SUBSET = 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s54-hud-keys.ts'
const HUD = 'apps/web/src/ui/AnchoredInstructionHUD.tsx'
const read = (path: string) => readFileSync(join(WEB, '..', '..', path), 'utf8')

const BANDS = [
  's54.anchored.band-inert-label',
  's54.anchored.band-procedural-label',
  's54.anchored.band-contextual-label',
  's54.anchored.band-master-label',
]

describe('anchored maturity band labels', () => {
  it('carries every band key in the surface subset the HUD registers', () => {
    const subset = read(SUBSET)
    for (const key of BANDS) expect(subset, key).toContain(`"${key}"`)
  })

  it('resolves each band key through a literal map, not a dynamic call', () => {
    const hud = read(HUD)
    expect(hud).toContain('BAND_LABEL_KEYS')
    expect(hud).not.toContain('t(currentMaturity.label)')
    for (const key of BANDS) expect(hud, key).toContain(`'${key}'`)
  })

  it('has Arabic for every band, different from the English', () => {
    for (const key of BANDS) {
      expect(ar[key], key).toBeDefined()
      expect(ar[key], key).not.toBe(en[key])
      expect(ar[key], key).toMatch(/[\u0600-\u06FF]/)
    }
  })
})

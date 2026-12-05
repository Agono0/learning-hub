/** Packs and privacy (spec 08 file 35, AMB-3304). */
import { describe, expect, it } from 'vitest'
import {
  PACK_PERMISSIONS,
  containsCode,
  loaderInterface,
  packDataInterface,
  permissionRequested,
  privacyRefusal,
  remoteReferences,
  servedLocally,
} from '../src/audio/pack-rules/privacy-rules'

describe('what a pack may contain', () => {
  it('contains no executable code', () => {
    expect(containsCode(['rain.ogg', 'bg.webp'])).toEqual([])
    expect(containsCode(['rain.ogg', 'main.js', 'mod.wasm'])).toEqual(['main.js', 'mod.wasm'])
  })

  it('references no remote asset', () => {
    expect(remoteReferences(['rain.ogg'])).toEqual([])
    expect(remoteReferences(['https://example.com/rain.ogg'])).toEqual([
      'https://example.com/rain.ogg',
    ])
  })
})

describe('what a pack can reach', () => {
  it('has no data interface and no permission list', () => {
    expect(packDataInterface()).toBeNull()
    expect(PACK_PERMISSIONS).toEqual([])
    expect(permissionRequested()).toBe(false)
  })

  it('is served locally and exposes no data or network interface', () => {
    expect(servedLocally()).toBe(true)
    expect(loaderInterface()).toEqual({ data: false, network: false })
  })

  it('names what a refused pack attempted', () => {
    expect(privacyRefusal([])).toBeNull()
    expect(privacyRefusal(['remote fetch', 'reads session state'])).toBe(
      'Pack refused: remote fetch, reads session state.',
    )
  })
})

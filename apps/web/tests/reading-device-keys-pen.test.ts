/**
 * The reading surface's reset clears every device key the surface writes (issue #2351).
 *
 * `/reading` carries the one reset control, and it removes exactly the keys
 * `reading-device-keys.ts` names. The pen settings sheet keeps its curve under `PEN_STORE_KEY`,
 * which was missing from that list, so the one device record with no way back was the pen.
 *
 * The coupling is read from the sheet's own source rather than repeated here: a rename on either
 * side fails this test instead of silently dropping the key from the reset.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { READING_DEVICE_KEYS } from '../src/components/reading/reading-device-keys'

const penSheet = readFileSync(
  new URL('../src/components/reading/PenSettings.tsx', import.meta.url),
  'utf8',
)

describe('the reading device keys', () => {
  it('names the key the pen settings sheet writes', () => {
    const declared = /export const PEN_STORE_KEY = '([^']+)'/.exec(penSheet)
    expect(declared).not.toBeNull()
    expect(READING_DEVICE_KEYS).toContain(declared![1])
  })

  it('carries the pen curve, so the reset can clear it', () => {
    expect(READING_DEVICE_KEYS).toContain('reading.pen')
  })

  it('has no duplicate key, which would clear one record twice', () => {
    expect(new Set(READING_DEVICE_KEYS).size).toBe(READING_DEVICE_KEYS.length)
  })
})

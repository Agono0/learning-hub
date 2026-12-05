import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { embedAllowed } from '../src/lib/embed-policy'

const here = dirname(fileURLToPath(import.meta.url))

describe('embed gate (PRM-057 media category)', () => {
  it('allows an embed when nothing is blocked', () => {
    expect(embedAllowed('')).toBe(true)
    expect(embedAllowed('ai')).toBe(true)
  })

  it('refuses the frame when media is off', () => {
    expect(embedAllowed('media')).toBe(false)
    expect(embedAllowed('ai,media')).toBe(false)
  })

  it('checks the host of the frame it is given', () => {
    expect(embedAllowed('media', 'https://example.invalid/x')).toBe(true)
    expect(embedAllowed('media', 'https://www.youtube.com/embed/abc')).toBe(false)
  })

  it('the only iframe in the app sits behind the gate', () => {
    const src = readFileSync(resolve(here, '../src/components/ambient/SceneBackground.tsx'), 'utf8')
    const iframe = src.indexOf('<iframe')
    expect(iframe).toBeGreaterThan(-1)
    const before = src.slice(0, iframe)
    expect(before).toContain('useEmbedAllowed')
    expect(before).toContain('!onlineScenesEnabled || !embedAllowed')
  })
})

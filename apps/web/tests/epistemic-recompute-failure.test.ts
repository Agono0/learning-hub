/** A failed recompute says so: nothing is computed in the browser, so "recomputed locally" was never true. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'

const studio = readFileSync(
  join(__dirname, '../src/components/EpistemicNetworkStudio.tsx'),
  'utf8',
)
const handler = studio.slice(studio.indexOf('const handleRecomputeModel'))
const catchBlock = handler.slice(handler.indexOf('} catch {'), handler.indexOf('} finally'))

describe('epistemic recompute outcome', () => {
  it('never claims a local recompute', () => {
    expect(studio).not.toContain('Model recomputed locally')
  })

  it('a thrown request is shown as a failure and leaves the model alone', () => {
    expect(catchBlock).toContain('setStatusFailed(true)')
    expect(catchBlock).toContain("t('s4q.ep.recomputeFailed')")
    expect(catchBlock).not.toContain('setModel')
  })

  it('a reply with no model is a failure too', () => {
    const noModel = handler.slice(handler.indexOf('} else {'), handler.indexOf('} catch {'))
    expect(noModel).toContain('setStatusFailed(true)')
  })

  it('a failure is drawn as an alert, not the green success banner', () => {
    expect(studio).toContain("role={statusFailed ? 'alert' : 'status'}")
  })

  it.each(['s4q.ep.recomputed', 's4q.ep.recomputeFailed'])('%s has en and Arabic copy', (key) => {
    expect(en[key]).toBeTruthy()
    expect(ar[key]).toMatch(/[\u0600-\u06FF]/)
  })
})

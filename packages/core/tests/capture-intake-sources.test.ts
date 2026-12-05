import { describe, expect, it } from 'vitest'
import { CAPTURE_INTAKE_SOURCES } from '../src/capture/index'
import { en } from '../src/i18n/catalogs/lanes/c1-capture-intake'

/**
 * The intake hub on `/ingest` renders whatever `CAPTURE_INTAKE_SOURCES` says, so the list is the
 * screen's only source of truth. These cases hold the two ways that list can go wrong in a way a
 * person would see: a source with no label (an empty tab) and a source the list forgot (a way in
 * that exists in the spec but nowhere on the screen).
 */
describe('CAPTURE_INTAKE_SOURCES', () => {
  it('offers every intake the spec names, once each', () => {
    const ids = CAPTURE_INTAKE_SOURCES.map((source) => source.id)
    expect(ids).toEqual(['clip', 'camera', 'files', 'mail', 'audio', 'drop'])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('labels every source with a key the catalog actually carries', () => {
    for (const source of CAPTURE_INTAKE_SOURCES) {
      expect(en[source.labelKey], source.labelKey).toBeTruthy()
      expect(en[source.labelKey].trim().length).toBeGreaterThan(0)
    }
  })

  it('says which rules answer for each source, and whether it works with no network', () => {
    for (const source of CAPTURE_INTAKE_SOURCES) {
      expect(source.rules.trim().length).toBeGreaterThan(0)
      expect(typeof source.worksOffline).toBe('boolean')
    }
    // A camera and a folder are on the device; a clip of a page and a forwarded mail are not.
    expect(CAPTURE_INTAKE_SOURCES.find((s) => s.id === 'camera')?.worksOffline).toBe(true)
    expect(CAPTURE_INTAKE_SOURCES.find((s) => s.id === 'files')?.worksOffline).toBe(true)
    expect(CAPTURE_INTAKE_SOURCES.find((s) => s.id === 'clip')?.worksOffline).toBe(false)
  })
})

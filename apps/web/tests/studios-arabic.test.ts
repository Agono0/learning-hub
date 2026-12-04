import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { SpatialCognitionStudio } from '../src/components/SpatialCognitionStudio'
import { DualCodingStudio } from '../src/components/DualCodingStudio'
import { RepresentationalFluencyStudio } from '../src/components/RepresentationalFluencyStudio'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l10c-studios'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l10c-studios.ar'

vi.mock('../src/lib/settings-store', () => ({ useStoredSetting: () => 'ar' }))

describe('Arabic studio chrome', () => {
  it.each([
    [SpatialCognitionStudio, 'مؤشرات الإدراك المكاني', 'بوتقة شيبرد ومتزلر'],
    [DualCodingStudio, 'مؤشرات الترميز المزدوج', 'بناء المخططات البصرية'],
    [RepresentationalFluencyStudio, 'استوديو الطلاقة في التمثيلات المتعددة', 'مؤشر الطلاقة'],
  ] as const)('renders translated studio and HUD labels', (Studio, heading, label) => {
    const html = renderToString(React.createElement(Studio as React.ComponentType))
    expect(html).toContain(heading)
    expect(html).toContain(label)
    expect(html).not.toMatch(/>studios\./)
    expect(html).toContain('dir="auto"')
  })
  it('shows the empty schema message instead of a blank studio', () => {
    const html = renderToString(React.createElement(DualCodingStudio, { initialSchemata: {} }))
    expect(html).toContain('لا تتوفر مخططات')
    expect(html).toContain('role="status"')
  })
  it('keeps lane key parity and non-empty Arabic for every new studio string', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const [key, text] of Object.entries(ar)) {
      expect(text.trim(), key).not.toBe('')
      if (!key.startsWith('studios.notes.count')) expect(text, key).toMatch(/[\u0600-\u06ff]/)
    }
  })
})

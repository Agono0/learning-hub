/** English runs inside an RTL page resolve their own direction, so ":", "." and "?" stay put. */
import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { SpatialCognitionStudio } from '../src/components/SpatialCognitionStudio'
import { DualCodingStudio } from '../src/components/DualCodingStudio'
import { RepresentationalFluencyStudio } from '../src/components/RepresentationalFluencyStudio'

describe('studio text direction', () => {
  it.each([
    ['spatial', SpatialCognitionStudio],
    ['dual coding', DualCodingStudio],
    ['representation', RepresentationalFluencyStudio],
  ] as const)('%s studio marks its text runs dir=auto', (_name, Studio) => {
    const html = renderToString(React.createElement(Studio as React.ComponentType))
    expect((html.match(/dir="auto"/g) ?? []).length).toBeGreaterThan(10)
  })
  it('the disparity label in the spatial HUD is isolated', () => {
    const html = renderToString(React.createElement(SpatialCognitionStudio))
    expect(html).toMatch(/<span[^>]*dir="auto"[^>]*>Disparity:<\/span>/)
  })
})

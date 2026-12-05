/**
 * @file packages/core/tests/sheets.test.ts
 * @description How a sheet arrives and how it can be dismissed (spec 16.70 TRN-004).
 *
 * The cases follow the rules in order: the distance is capped, reduced motion fades instead of sliding,
 * there is always a dismissal that is not a gesture, and there is a scrim.
 */

import { describe, expect, it } from 'vitest'
import {
  SHEET_DISTANCE_CAP_PX,
  SHEET_HAS_SCRIM,
  dismissalRoutes,
  sheetDistance,
  sheetMotion,
} from '../src/transitions/sheets'

describe('TRN-004 modal and sheet motion', () => {
  it('caps the distance a sheet travels', () => {
    expect(SHEET_DISTANCE_CAP_PX).toBe(24)
    expect(sheetDistance(8)).toBe(8)
    expect(sheetDistance(400)).toBe(24)
    expect(sheetDistance(-10)).toBe(0)
  })

  it('fades instead of sliding when motion is reduced', () => {
    expect(sheetMotion(false)).toBe('slide')
    expect(sheetMotion(true)).toBe('fade')
  })

  it('always offers a dismissal that is not a gesture', () => {
    const routes = dismissalRoutes()
    expect(routes).toContain('button')
    expect(routes).toContain('escape')
    expect(routes).toContain('gesture')
  })

  it('keeps a scrim behind the sheet', () => {
    expect(SHEET_HAS_SCRIM).toBe(true)
  })
})

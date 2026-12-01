/**
 * @file packages/core/tests/deep-link-map.test.ts
 * @description The route map a deep link resolves through (spec 16.12 DPL-006).
 *
 * The cases follow the rules in order: the map carries a version, it knows every kind, each kind has a
 * route, and an unknown kind resolves to nothing rather than to a guess.
 */

import { describe, expect, it } from 'vitest'
import {
  LINK_KINDS,
  LINK_MAP_VERSION,
  LINK_ROUTES,
  knowsKind,
  routeFor,
} from '../src/deep-links/map'

describe('DPL-006 the route map', () => {
  it('carries a version', () => {
    expect(LINK_MAP_VERSION).toBeGreaterThanOrEqual(1)
  })

  it('gives every kind a route', () => {
    for (const kind of LINK_KINDS) {
      expect(LINK_ROUTES[kind]).toBeTruthy()
    }
    expect(Object.keys(LINK_ROUTES).sort()).toEqual([...LINK_KINDS].sort())
  })

  it('builds the route for an id', () => {
    expect(routeFor('page', 'p-1')).toBe('/pages/p-1')
    expect(routeFor('card', 'c 1')).toBe('/cards/c%201')
    expect(routeFor('settings', '')).toBe('/settings')
  })

  it('answers nothing for a kind it does not know', () => {
    expect(knowsKind('page')).toBe(true)
    expect(knowsKind('invoice')).toBe(false)
    expect(routeFor('invoice', '1')).toBeNull()
  })
})

/**
 * @file packages/core/tests/deep-links.test.ts
 * @description One link shape for every surface (spec 16.12 DPL-001).
 *
 * The cases follow the rules in order: an ordinary https link on our own host, one builder for every
 * target kind, the target and nothing else in the path, and a parse that refuses a lookalike host.
 */

import { describe, expect, it } from 'vitest'
import { buildLink, carriesIdentifiers, parseLink } from '../src/deep-links/index'

const BASE = 'https://hub.example.test'

describe('DPL-001 one link format', () => {
  it('builds an https link on our own host for each kind', () => {
    expect(buildLink(BASE, { kind: 'page', id: 'p-1' })).toBe(`${BASE}/pages/p-1`)
    expect(buildLink(BASE, { kind: 'card', id: 'c-1' })).toBe(`${BASE}/cards/c-1`)
    expect(buildLink(BASE, { kind: 'course', id: 'k-1' })).toBe(`${BASE}/courses/k-1`)
    expect(buildLink(BASE, { kind: 'settings', id: '' })).toBe(`${BASE}/settings`)
  })

  it('tolerates a base with a trailing slash', () => {
    expect(buildLink(`${BASE}/`, { kind: 'page', id: 'p-1' })).toBe(`${BASE}/pages/p-1`)
  })

  it('refuses to build a kind the map does not know', () => {
    expect(() => buildLink(BASE, { kind: 'invoice' as never, id: '1' })).toThrow(
      /unknown link kind/,
    )
  })

  it('carries the target and nothing else', () => {
    const link = buildLink(BASE, { kind: 'page', id: 'p-1' })
    expect(carriesIdentifiers(link)).toBe(false)
    expect(carriesIdentifiers(`${BASE}/pages/p-1?email=a%40b.test`)).toBe(true)
    expect(carriesIdentifiers(`${BASE}/pages/p-1?token=abc`)).toBe(true)
  })

  it('reads a link back into a target', () => {
    expect(parseLink(BASE, `${BASE}/pages/p-1`)).toEqual({ kind: 'page', id: 'p-1' })
    expect(parseLink(BASE, `${BASE}/settings`)).toEqual({ kind: 'settings', id: '' })
    expect(parseLink(BASE, `${BASE}/cards/c%201`)).toEqual({ kind: 'card', id: 'c 1' })
  })

  it('refuses another host, another shape, and an unknown kind', () => {
    expect(parseLink(BASE, 'https://lookalike.test/pages/p-1')).toBeNull()
    expect(parseLink(BASE, `${BASE}/pages`)).toBeNull()
    expect(parseLink(BASE, `${BASE}/pages/p-1/extra`)).toBeNull()
    expect(parseLink(BASE, `${BASE}/invoices/1`)).toBeNull()
    expect(parseLink(BASE, 'not a url')).toBeNull()
  })
})

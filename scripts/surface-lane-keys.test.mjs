import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calledSurfaceKeys, deriveSurfaceLanes } from './lib/surface-lane-keys.mjs'

const key = 's4.el.failure.loadTitle'
const lanes = new Map([
  [key, ['s4-english-leftovers']],
  ['other.literal', ['literal-lane']],
])

test('a stale literal-only exclusion cannot strip a currently called lane', () => {
  const called = calledSurfaceKeys("opts.t('s4.el.failure.loadTitle', { what: noun })")
  assert.deepEqual(
    deriveSurfaceLanes(new Set([key]), called, lanes, [], ['s4-english-leftovers']),
    ['s4-english-leftovers'],
  )
})

test('literal-only lanes stay excluded until a call needs them; eager lanes stay excluded', () => {
  assert.deepEqual(
    deriveSurfaceLanes(new Set(['other.literal']), new Set(), lanes, [], ['literal-lane']),
    [],
  )
  assert.deepEqual(
    deriveSurfaceLanes(new Set([key]), new Set([key]), lanes, ['s4-english-leftovers']),
    [],
  )
})

test('a lane the manifest already names stays when only a literal mentions it', () => {
  assert.deepEqual(
    deriveSurfaceLanes(
      new Set(['other.literal']),
      new Set(),
      lanes,
      [],
      ['literal-lane'],
      ['literal-lane'],
    ),
    ['literal-lane'],
  )
  assert.deepEqual(
    deriveSurfaceLanes(new Set(['other.literal']), new Set(), lanes, [], ['literal-lane'], []),
    [],
  )
})

test('a called key without the gate key shape names no lane', () => {
  const hyphenated = 'bil-integrity.seller.error'
  const map = new Map([[hyphenated, ['bil-integrity']]])
  assert.deepEqual(deriveSurfaceLanes(new Set(), new Set([hyphenated]), map, []), [])
})

test('both quote styles, camelCase, and member calls use the gate call syntax', () => {
  assert.deepEqual(
    [...calledSurfaceKeys(`opts.t('${key}', {}); t("other.literal"); const x = 'not.a.call'`)],
    [key, 'other.literal'],
  )
})

// Deletable control: removing calledLanes.has(lane) from deriveSurfaceLanes makes the first
// regression return [] again, recreating the src/lib lane removal without needing the full app.

test('repeated calls stay countable and scans do not share regex state', () => {
  const source = `t('${key}'); t('${key}');`
  assert.deepEqual(calledSurfaceKeys(source), [key, key])
  assert.deepEqual(calledSurfaceKeys(source), [key, key])
})

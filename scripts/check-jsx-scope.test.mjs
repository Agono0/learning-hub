import test from 'node:test'
import assert from 'node:assert/strict'
import { scopeProblems } from './check-jsx-scope.mjs'

const names = (source) => scopeProblems(source).map((p) => `${p.kind}:${p.name}`)

test('a component used as a tag with no import is reported', () => {
  assert.deepEqual(names('export function P() {\n  return <InstalledThemesPanel />\n}\n'), [
    'jsx:InstalledThemesPanel',
  ])
})

test('the same component imported is not reported', () => {
  const source = [
    "import { InstalledThemesPanel } from './panel'",
    'export function P() {',
    '  return <InstalledThemesPanel />',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('a hook called with no import is reported, which is what shipped on /planner', () => {
  const source = [
    "import React, { useState } from 'react'",
    'export function P() {',
    '  const [a] = useState(0)',
    '  useEffect(() => {}, [])',
    '  return <div>{a}</div>',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), ['hook:useEffect'])
})

test('a hook imported from another module is not reported', () => {
  const source = [
    "import { useQuery } from '@tanstack/react-query'",
    'export function P() {',
    '  useQuery({ queryKey: [] })',
    '  return null',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('a component declared in the same file is not reported', () => {
  const source = [
    'function Row() {',
    '  return <tr />',
    '}',
    'export function P() {',
    '  return <Row />',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('a tag reached through a namespace import is judged by its root', () => {
  const source = [
    "import * as UI from '@/ui'",
    'export function P() {',
    '  return <UI.Card />',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('a local hook declared in the file is not reported', () => {
  const source = [
    'function useThing() {',
    '  return 1',
    '}',
    'export function P() {',
    '  const v = useThing()',
    '  return <div>{v}</div>',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('an intrinsic element is not a component', () => {
  assert.deepEqual(names('export function P() {\n  return <div />\n}\n'), [])
})

test('a destructured prop or parameter is in scope', () => {
  const source = [
    'export function P({ Row }: { Row: () => JSX.Element }) {',
    '  return <Row />',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('createImageBitmap is a browser global, not a missing import', () => {
  const source = [
    'export async function f(file) {',
    '  const bitmap = await createImageBitmap(file)',
    '  return bitmap.width',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

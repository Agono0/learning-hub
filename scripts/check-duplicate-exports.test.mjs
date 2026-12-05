import test from 'node:test'
import assert from 'node:assert/strict'
import { duplicateExports } from './check-duplicate-exports.mjs'

const names = (source) => duplicateExports(source).map((p) => p.name)

test('two consts with one name are a duplicate', () => {
  assert.deepEqual(names('export const a = 1\nexport const a = 2\n'), ['a'])
})

test('a function overload set is not a duplicate', () => {
  const source = [
    'export function f(layout: "a", content: A): string[]',
    'export function f(layout: "b", content: B): string[]',
    'export function f(layout: L, content: C): string[]',
    'export function f(layout: L, content: C): string[] {',
    '  return []',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('two interfaces with one name merge, so they are not a duplicate', () => {
  assert.deepEqual(
    names('export interface A { x: string }\nexport interface A { y: string }\n'),
    [],
  )
})

test('two type aliases with one name are a duplicate', () => {
  assert.deepEqual(names('export type T = string\nexport type T = number\n'), ['T'])
})

test('a type alias and an interface with one name are a duplicate', () => {
  assert.deepEqual(names('export interface A { x: string }\nexport type A = string\n'), ['A'])
})

test('a value and a type with one name are legal and stay unflagged', () => {
  assert.deepEqual(names('export const A = 1\nexport interface A { x: string }\n'), [])
})

test('a const beside a function with one name is a duplicate', () => {
  assert.deepEqual(names('export function f() {}\nexport const f = 1\n'), ['f'])
})

test('barrel re-export chains are never duplicates', () => {
  assert.deepEqual(names("export * from './a'\nexport * from './b'\nexport { x } from './c'\n"), [])
})

test('distinct names and nested declarations are clean', () => {
  const source = [
    'export const a = 1',
    'const inner = 1',
    'export function f() {',
    '  const a = 2',
    '  return a + inner',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('the reported lines point at both declarations', () => {
  const [problem] = duplicateExports('\nexport const a = 1\nexport const a = 2\n')
  assert.deepEqual(
    problem.kinds.map((d) => d.line),
    [2, 3],
  )
})

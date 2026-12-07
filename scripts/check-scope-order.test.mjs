// Run: node --test scripts/check-scope-order.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compilerCrash, parseDiagnostics, verdict } from './check-scope-order.mjs'

test('a tsc that finished, clean or with diagnostics, is not a crash', () => {
  for (const status of [0, 1, 2]) assert.equal(compilerCrash({ status, signal: null }), null)
})

test('a tsc that ran out of memory or was killed is a crash, never a clean scan', () => {
  assert.match(compilerCrash({ status: 134, signal: null }) ?? '', /134/)
  assert.match(compilerCrash({ status: null, signal: 'SIGKILL' }) ?? '', /SIGKILL/)
  assert.match(
    compilerCrash({ status: 1, signal: null, stderr: 'FATAL ERROR: heap out of memory' }) ?? '',
    /memory/,
  )
})

test('the diagnostics a finished tsc prints are parsed', () => {
  const out = "a.tsx(2,15): error TS2448: Block-scoped variable 'b' used before its declaration.\n"
  assert.equal(parseDiagnostics(out).useBeforeDeclaration.length, 1)
})

test('a run that did not finish is never a clean scan, whatever it found', () => {
  // The bug this holds: summing diagnostics across buckets lets an unread bucket contribute zero,
  // and a zero total then reads as clean.
  assert.equal(verdict({ unread: 1 }), 2)
  assert.equal(verdict({ unread: 1, declarations: 0, assignments: 0 }), 2)
  assert.equal(verdict({ unread: 0 }), 0)
  assert.equal(verdict({ unread: 0, declarations: 1 }), 1)
  assert.equal(verdict({ unread: 0, assignments: 2, strict: true }), 1)
  assert.equal(verdict({ unread: 0, assignments: 2, strict: false }), 0)
})

// The conflict-marker rule, driven directly: an unresolved merge is caught, and a markdown setext
// underline is not. Run: node --test scripts/check-conflict-markers.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findMarkers } from './check-conflict-markers.mjs'

test('every marker line of an unresolved merge is reported with its line number', () => {
  const text = ['a', '<<<<<<< HEAD', 'mine', '=======', 'theirs', '>>>>>>> origin/main', 'b'].join(
    '\n',
  )
  assert.deepEqual(findMarkers([{ path: 'x.ts', text }]), [
    { path: 'x.ts', line: 2, marker: '<<<<<<<' },
    { path: 'x.ts', line: 4, marker: '=======' },
    { path: 'x.ts', line: 6, marker: '>>>>>>>' },
  ])
})

test('a markdown setext underline is left alone', () => {
  const text = ['Title', '=======', 'body'].join('\n')
  assert.deepEqual(findMarkers([{ path: 'doc.md', text }]), [])
})

test('a clean file has nothing to report', () => {
  assert.deepEqual(findMarkers([{ path: 'x.ts', text: 'const a = 1\n' }]), [])
})

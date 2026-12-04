/**
 * The conflict-marker rule, driven directly: an unresolved merge is caught, and a markdown setext
 * underline is not.
 */
import { describe, expect, it } from 'vitest'
import { findMarkers } from './check-conflict-markers.mjs'

describe('findMarkers', () => {
  it('reports every marker line of an unresolved merge, with its line number', () => {
    const text = ['a', '<<<<<<< HEAD', 'mine', '=======', 'theirs', '>>>>>>> origin/main', 'b'].join('\n')
    expect(findMarkers([{ path: 'x.ts', text }])).toEqual([
      { path: 'x.ts', line: 2, marker: '<<<<<<<' },
      { path: 'x.ts', line: 4, marker: '=======' },
      { path: 'x.ts', line: 6, marker: '>>>>>>>' },
    ])
  })

  it('leaves a markdown setext underline alone', () => {
    const text = ['Title', '=======', 'body'].join('\n')
    expect(findMarkers([{ path: 'doc.md', text }])).toEqual([])
  })

  it('finds nothing in a clean file', () => {
    expect(findMarkers([{ path: 'x.ts', text: 'const a = 1\n' }])).toEqual([])
  })
})

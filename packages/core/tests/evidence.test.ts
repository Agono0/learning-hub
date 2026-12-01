import { describe, expect, it } from 'vitest'
import {
  entriesIn,
  evidenceRows,
  evidenceTable,
  parseEntry,
  stateLabel,
} from '../src/reading/evidence'

const entry = `### CIT-001 Cite a passage

- **Repo placement:** \`packages/core/src/reading/cite.ts\` (new), tests \`packages/core/tests/cite.test.ts\` (new)
- **Baseline:** \`[x]\` a file exists.
`

const openEntry = `### CIT-005 Text to speech reading

- **Repo placement:** \`packages/core/src/reading/tts.ts\` (new)
- **Baseline:** \`[ ]\` nothing exists for this yet.
`

describe('reading evidence table (CIT-008)', () => {
  it('reads the id, the baseline box and the first placement path', () => {
    expect(parseEntry(entry)).toEqual({
      id: 'CIT-001',
      hasBaseline: true,
      evidenceFile: 'packages/core/src/reading/cite.ts',
    })
    expect(parseEntry(openEntry)).toEqual({
      id: 'CIT-005',
      hasBaseline: false,
      evidenceFile: 'packages/core/src/reading/tts.ts',
    })
    expect(parseEntry('no entry here')).toBeNull()
  })

  it('nothing is verified without a file that was read', () => {
    const facts = entriesIn(`${entry}\n${openEntry}`)
    expect(facts.map((f) => f.id)).toEqual(['CIT-001', 'CIT-005'])
    const rows = evidenceRows(facts, [])
    expect(rows.map((r) => r.state)).toEqual(['unverified', 'open'])
    const read = evidenceRows(facts, ['packages/core/src/reading/cite.ts'])
    expect(read.map((r) => r.state)).toEqual(['verified', 'open'])
  })

  it('an unverified item says unverified in the table', () => {
    expect(stateLabel('unverified')).toContain('unverified')
    const table = evidenceTable(evidenceRows(entriesIn(entry), []), { batch: 'area 24' })
    expect(table.split('\n')[0]).toBe('| Entry | State | Evidence |')
    expect(table).toContain(
      '| CIT-001 | unverified - evidence file not read | packages/core/src/reading/cite.ts |',
    )
    expect(table).toContain('Updated in area 24.')
  })
})

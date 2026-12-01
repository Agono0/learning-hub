import { describe, expect, it } from 'vitest'
import {
  SHARE_KINDS,
  defaultShare,
  revokeFile,
  shareFileOnly,
  shareRows,
  summarySentence,
  transcriptMark,
} from '../src/reading/share'

describe('sharing without leaking annotations (RDX-004)', () => {
  it('only the file is shared by default', () => {
    expect(defaultShare()).toEqual({
      file: 'none',
      annotations: 'none',
      statistics: 'none',
      transcripts: 'none',
    })
    const choices = shareFileOnly()
    expect(choices.file).toBe('link')
    expect(
      shareRows(choices)
        .filter((r) => r.audience !== 'none')
        .map((r) => r.kind),
    ).toEqual(['file'])
    expect(summarySentence(choices)).toBe('l6.share.summary.fileOnly')
  })

  it('statistics stay private unless explicitly chosen, and the row says so', () => {
    const rows = shareRows({ ...shareFileOnly(), statistics: 'people' })
    expect(rows.find((r) => r.kind === 'statistics')?.noteKey).toBe('l6.share.statsExplicit')
    expect(shareRows(shareFileOnly()).every((r) => r.noteKey === null)).toBe(true)
  })

  it('a shared transcript is marked as machine made', () => {
    expect(transcriptMark(shareFileOnly())).toBeNull()
    expect(transcriptMark({ ...shareFileOnly(), transcripts: 'link' })).toBe('l6.share.machineMade')
  })

  it('revoking the file revokes the derived shares made in the same dialog', () => {
    const choices = {
      file: 'link',
      annotations: 'link',
      statistics: 'none',
      transcripts: 'link',
    } as const
    const after = revokeFile(choices, ['file', 'annotations', 'transcripts'])
    expect(after).toEqual({
      file: 'none',
      annotations: 'none',
      statistics: 'none',
      transcripts: 'none',
    })
    const separate = revokeFile(choices, ['file'])
    expect(separate.annotations).toBe('link')
  })

  it('the summary sentence follows what is actually shared', () => {
    expect(summarySentence(defaultShare())).toBe('l6.share.summary.nothing')
    expect(summarySentence({ ...shareFileOnly(), annotations: 'link' })).toBe(
      'l6.share.summary.more',
    )
    expect(SHARE_KINDS).toHaveLength(4)
  })
})

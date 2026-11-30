import { describe, expect, it } from 'vitest'
import { defaultRegistry, parseBlock, textToRuns, type Block } from '../src/blocks'
import { resolveFragment } from '../src/pages/links'

function heading(id: string, text: string, position: string): Block {
  return parseBlock(
    defaultRegistry,
    { id, type: 'heading', props: { level: 1 }, text: textToRuns(text), position },
    'p1',
  )
}

describe('resolveFragment with duplicate headings', () => {
  it('picks the first heading in reading order whatever the array order is', () => {
    const first = heading('01HZX3K9M2Q4R5T6V7W8X9Y0ZA', 'Same', 'a')
    const second = heading('01HZX3K9M2Q4R5T6V7W8X9Y0ZB', 'Same', 'b')
    expect(resolveFragment([second, first], 'p1', { heading: 'Same' })?.id).toBe(first.id)
    expect(resolveFragment([first, second], 'p1', { heading: 'Same' })?.id).toBe(first.id)
  })
})

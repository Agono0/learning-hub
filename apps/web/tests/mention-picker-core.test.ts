import { describe, expect, it } from 'vitest'
import { filterMentions, mentionQuery } from '@/components/pages/MentionPicker'

const people = [
  { id: '1', name: 'Sara Ahmed', hint: 'sara@example.com' },
  { id: '2', name: 'Ahmed Mohamed' },
  { id: '3', name: 'أحمد محمود' },
  { id: '4', name: 'Samir' },
]

describe('mention trigger (PGS-315)', () => {
  it('opens at the start of the comment and after a space', () => {
    expect(mentionQuery('@sa', 3)).toBe('sa')
    expect(mentionQuery('hi @sa', 6)).toBe('sa')
  })

  it('stays closed inside a word, so an email address does not open the picker', () => {
    expect(mentionQuery('mail me at sara@example', 23)).toBeNull()
  })

  it('reads the caret as code points so Arabic names keep their offsets', () => {
    expect(mentionQuery('مرحبا @سارة', 11)).toBe('سارة')
  })
})

describe('mention ranking (PGS-315)', () => {
  it('matches an Arabic name typed without its hamza', () => {
    expect(filterMentions(people, 'احمد').map((person) => person.id)).toContain('3')
  })

  it('ranks a name that starts with the query ahead of one that only contains it', () => {
    expect(filterMentions(people, 'sam').map((person) => person.id)).toEqual(['4'])
  })

  it('still matches a hint, which core does not read', () => {
    expect(filterMentions(people, 'sara@example').map((person) => person.id)).toEqual(['1'])
  })

  it('caps the popover', () => {
    expect(filterMentions(people, '', 2)).toHaveLength(2)
  })
})

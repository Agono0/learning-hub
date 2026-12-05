/** Voice note visibility, copies and share links (COL-692). */
import { describe, expect, it } from 'vitest'
import { canDelete, canHear, notesForDeckCopy, notesForShareLink } from '../src/voice/visibility'

const notes = [{ id: 'n1', authorId: 'a', cardId: 'c', deckId: 'd', bytes: 10 }]

describe('COL 692 who can hear a voice note', () => {
  it('read access plays, guests do not', () => {
    expect(canHear('viewer')).toBe(true)
    expect(canHear('owner')).toBe(true)
    expect(canHear('guest')).toBe(false)
  })

  it('a member deletes their own note; an editor deletes any', () => {
    expect(canDelete({ actorId: 'a', actorRole: 'viewer', authorId: 'a' })).toBe(true)
    expect(canDelete({ actorId: 'b', actorRole: 'viewer', authorId: 'a' })).toBe(false)
    expect(canDelete({ actorId: 'b', actorRole: 'editor', authorId: 'a' })).toBe(true)
  })

  it('a deck copy carries no notes', () => {
    expect(notesForDeckCopy(notes)).toEqual([])
  })

  it('a share link carries no notes unless the owner includes them', () => {
    expect(notesForShareLink(notes, false)).toEqual([])
    expect(notesForShareLink(notes, true)).toEqual(notes)
  })
})

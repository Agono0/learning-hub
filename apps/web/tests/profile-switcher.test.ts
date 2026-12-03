/**
 * The device profile list: what the settings store round trip keeps, how a new profile gets its id,
 * and the case that breaks quietly - removing the profile that is currently in use.
 */
import { describe, expect, it } from 'vitest'
import { switchProfile } from '@learning-hub/core/privacy/profiles'
import {
  activeAfterRemoval,
  parseProfiles,
  profileIdFor,
  serializeProfiles,
} from '../src/components/ProfileSwitcherPanel'

const ali = { id: 'ali', name: 'Ali' }
const sara = { id: 'sara', name: 'Sara' }

describe('device profiles', () => {
  it('round trips the list through the stored string', () => {
    expect(parseProfiles(serializeProfiles([ali, sara]))).toEqual([ali, sara])
  })

  it('reads nothing out of a value a previous build or a hand edit left behind', () => {
    expect(parseProfiles('')).toEqual([])
    expect(parseProfiles('not json')).toEqual([])
    expect(parseProfiles('{"id":"ali"}')).toEqual([])
    expect(parseProfiles('[{"id":"","name":"No id"},{"id":"ok","name":""},null]')).toEqual([])
  })

  it('gives a new profile a stable id and does not reuse one', () => {
    expect(profileIdFor('Ali', [])).toBe('ali')
    expect(profileIdFor('Ali', [ali])).toBe('ali-2')
    expect(profileIdFor('  ', [])).toBe('profile')
    expect(profileIdFor('أحمد', [])).toBe('أحمد')
  })

  it('moves the active pointer when the active profile is removed', () => {
    expect(activeAfterRemoval([ali, sara], 'ali', 'ali')).toBe('sara')
    expect(activeAfterRemoval([ali, sara], 'sara', 'ali')).toBe('sara')
    expect(activeAfterRemoval([ali], 'ali', 'ali')).toBe('')
  })

  it('switching locks the profile it leaves and keeps one active', () => {
    const first = switchProfile({ activeId: 'ali', locked: [] }, 'sara', [ali, sara])
    expect(first.state.activeId).toBe('sara')
    expect(first.state.locked).toEqual(['ali'])
    expect(first.lockedPrevious).toBe('ali')
  })
})

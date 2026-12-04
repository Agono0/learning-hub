import { describe, expect, it } from 'vitest'
import { buildCollectionBody, parseThemeIds } from '../src/lib/collection-draft'

describe('the collection form draft', () => {
  it('reads one theme id per line, trimming and dropping blanks', () => {
    expect(parseThemeIds('  calm\n\n focus \r\n')).toEqual(['calm', 'focus'])
  })

  it('counts a repeated id once, so the item count is what the rules see', () => {
    expect(parseThemeIds('calm\ncalm\nfocus')).toEqual(['calm', 'focus'])
  })

  it('sends the shape the create route takes', () => {
    expect(
      buildCollectionBody({ title: ' Evening ', ownerKind: 'team', themeIds: 'a\nb' }),
    ).toEqual({
      title: 'Evening',
      ownerKind: 'team',
      items: [{ themeId: 'a' }, { themeId: 'b' }],
    })
  })

  it('has nothing to send without a title or without a theme', () => {
    expect(buildCollectionBody({ title: '   ', ownerKind: 'user', themeIds: 'a' })).toBeNull()
    expect(
      buildCollectionBody({ title: 'Evening', ownerKind: 'user', themeIds: '\n\n' }),
    ).toBeNull()
  })
})

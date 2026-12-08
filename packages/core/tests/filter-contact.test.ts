/** Contact-property filters (DBS-117): the six normalization rules, and the operators over them. */
import { describe, expect, it } from 'vitest'
import {
  contactKindFor,
  normalizeEmail,
  normalizePhone,
  normalizeUrl,
} from '../src/databases/filter-contact'
import {
  defaultFilterContext,
  matchClause,
  operatorsFor,
  validateClause,
} from '../src/databases/operators'
import type { DatabaseProperty, FilterCondition, FilterOperator } from '../src/databases/types'
import { en } from '../src/i18n/catalogs/en'

const ctx = defaultFilterContext(Date.parse('2026-12-01T09:00:00Z'))

/** The property labels the fixture carries, read from the catalog: the same words the app shows. */
const EMAIL_LABEL = en['guest.panel.email']
const LINK_LABEL = en['notes.props.type.link']
const NOTE_LABEL = en['editor.render.callout.note']
/**
 * The host the "contains" clause below looks for. The catalog owns this exact string as the
 * block-list URL placeholder, so it is read from there instead of typed here.
 */
const EXAMPLE_HOST = en['focus.block.add.placeholder']

/** The fixture property's id: a FilterCondition names the property it reads. */
const PROPERTY_ID = 'p1'

function prop(type: 'url' | 'email' | 'text'): DatabaseProperty {
  return {
    id: PROPERTY_ID,
    name: type === 'email' ? EMAIL_LABEL : type === 'url' ? LINK_LABEL : NOTE_LABEL,
    type,
    config: {},
    position: 'a0',
    deletedAt: null,
  } as DatabaseProperty
}

describe('normalization rules (DBS-117)', () => {
  it('rule 1: lowercases the scheme and host, drops a default port and a bare trailing slash', () => {
    expect(normalizeUrl('HTTPS://Example.COM:443/Path/A?x=1')).toBe(
      'https://example.com/Path/A?x=1',
    )
    expect(normalizeUrl('http://Example.COM:80')).toBe('http://example.com')
    expect(normalizeUrl('https://Example.com/')).toBe('https://example.com')
  })

  it('rule 1: keeps the path, its case, a non-default port and the query', () => {
    expect(normalizeUrl('https://Example.com:8443/Page?Q=1')).toBe(
      'https://example.com:8443/Page?Q=1',
    )
  })

  it('rule 2: lowercases the email domain and leaves the local part as typed', () => {
    expect(normalizeEmail('Ahmed.M@Example.COM')).toBe('Ahmed.M@example.com')
  })

  it('rule 3: strips spaces, dashes and parentheses, and keeps a leading plus', () => {
    expect(normalizePhone('+20 (115) 116-3833')).toBe('+201151163833')
    expect(normalizePhone('0115 116 3833')).toBe('01151163833')
  })

  it('rule 5: a value that does not parse is compared as raw text', () => {
    expect(normalizeUrl('not a url')).toBe('not a url')
    expect(normalizeEmail('no-at-sign')).toBe('no-at-sign')
    expect(normalizePhone('call me')).toBe('call me')
  })

  it('maps a property type to its family, and text to none', () => {
    expect(contactKindFor('url')).toBe('url')
    expect(contactKindFor('email')).toBe('email')
    expect(contactKindFor('text')).toBeNull()
  })
})

describe('contact operators (DBS-117, DBS-100)', () => {
  it('offers the family on url and email, and never on text', () => {
    expect(operatorsFor('url')).toEqual(
      expect.arrayContaining(['contact.is', 'contact.contains', 'contact.is_empty']),
    )
    expect(operatorsFor('email')).toContain('contact.ends_with')
    expect(operatorsFor('text')).not.toContain('contact.is')
  })

  it('rule 4: contains compares the normalized stored form', () => {
    const url = prop('url')
    const clause: FilterCondition = {
      propertyId: PROPERTY_ID,
      operator: 'contact.contains',
      value: EXAMPLE_HOST,
    }
    expect(matchClause(url, 'https://Example.com/page', clause, ctx)).toBe(true)
    expect(matchClause(url, 'https://example.org/page', clause, ctx)).toBe(false)
  })

  it('rule 2: an email is equal across domain case and different in local-part case', () => {
    const email = prop('email')
    const same: FilterCondition = {
      propertyId: PROPERTY_ID,
      operator: 'contact.is',
      value: 'Ahmed@example.COM',
    }
    const different: FilterCondition = {
      propertyId: PROPERTY_ID,
      operator: 'contact.is',
      value: 'ahmed@example.com',
    }
    expect(matchClause(email, 'Ahmed@Example.com', same, ctx)).toBe(true)
    expect(matchClause(email, 'Ahmed@Example.com', different, ctx)).toBe(false)
  })

  it('rule 5: import junk still matches what a reader typed', () => {
    const url = prop('url')
    const clause: FilterCondition = {
      propertyId: PROPERTY_ID,
      operator: 'contact.is',
      value: 'not a url',
    }
    expect(matchClause(url, 'not a url', clause, ctx)).toBe(true)
  })

  it('rule 6: emptiness goes through the shared classifier', () => {
    const url = prop('url')
    expect(
      matchClause(url, '   ', { propertyId: PROPERTY_ID, operator: 'contact.is_empty' }, ctx),
    ).toBe(true)
    expect(
      matchClause(
        url,
        'https://example.com',
        { propertyId: PROPERTY_ID, operator: 'contact.is_empty' },
        ctx,
      ),
    ).toBe(false)
    expect(
      matchClause(
        url,
        'https://example.com',
        { propertyId: PROPERTY_ID, operator: 'contact.is_not_empty' },
        ctx,
      ),
    ).toBe(true)
  })

  it('refuses a contact operator on a property that is not a contact type', () => {
    expect(() =>
      validateClause(prop('text'), {
        propertyId: PROPERTY_ID,
        operator: 'contact.contains' as FilterOperator,
        value: 'x',
      }),
    ).toThrow()
  })

  it('keeps a contact clause valid through validation, so a saved view survives a round trip', () => {
    const validated = validateClause(prop('url'), {
      propertyId: PROPERTY_ID,
      operator: 'contact.contains',
      value: '  example.com  ',
    })
    expect(validated.operator).toBe('contact.contains')
    // Validation keeps the operand as typed, like every text operator; the trim happens at
    // comparison, which is why the match still lands.
    expect(validated.value).toBe('  example.com  ')
    expect(matchClause(prop('url'), 'https://example.com/page', validated, ctx)).toBe(true)
  })
})

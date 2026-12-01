import { expect, it } from 'vitest'
import { addProperty, createDatabase, validatePresentation } from '../src/databases/index'
import {
  DatabaseError,
  type DatabaseState,
  type DatabaseView,
  type ViewConfig,
  type ViewLayout,
} from '../src/databases/types'

const id = (n: number) => String(n).padStart(26, '0')

function seed(): DatabaseState {
  let state = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Presentation',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  for (const n of [6, 7, 8, 9])
    state = addProperty(state, { id: id(n), name: 'Field ' + n, type: 'text' })
  return addProperty(state, { id: id(10), name: 'Created', type: 'created_time' })
}

function view(layout: ViewLayout, config: Partial<ViewConfig>): DatabaseView {
  return {
    id: id(5),
    name: 'View',
    layout,
    position: 'a0',
    config: {
      version: 1,
      visiblePropertyIds: [id(4), id(6), id(7), id(8), id(9)],
      filter: { op: 'and', items: [] },
      sorts: [],
      groupBy: null,
      showNewProperties: true,
      ...config,
    },
  }
}

function deleted(state: DatabaseState, propertyId: string): DatabaseState {
  return {
    ...state,
    properties: state.properties.map((p) => (p.id === propertyId ? { ...p, deletedAt: 1 } : p)),
  }
}

function refusalCode(state: DatabaseState, candidate: DatabaseView): string {
  try {
    validatePresentation(state, candidate)
  } catch (error) {
    if (error instanceof DatabaseError) return error.code
    throw error
  }
  return 'no error'
}

const withConfig = (key: 'gallery' | 'feed' | 'form', config: unknown) =>
  ({ [key]: config }) as unknown as Partial<ViewConfig>
const gallery = (config: unknown) => view('gallery', withConfig('gallery', config))
const feed = (config: unknown) => view('feed', withConfig('feed', config))
const form = (config: unknown) => view('form', withConfig('form', config))

const validGallery = {
  coverPropertyId: null,
  fit: 'cover',
  size: 'medium',
  showPropertyIds: [id(6), id(7)],
}
const validFeed = { datePropertyId: null, showPropertyIds: [id(6)], order: 'newest' }
const validForm = {
  fieldPropertyIds: [id(6)],
  requiredPropertyIds: [id(6)],
  labels: {},
  thankYou: 'Thanks',
  publicLink: false,
}

it('accepts well-formed gallery, feed and form settings', () => {
  const state = seed()
  expect(refusalCode(state, gallery(validGallery))).toBe('no error')
  expect(refusalCode(state, feed(validFeed))).toBe('no error')
  expect(refusalCode(state, form(validForm))).toBe('no error')
  expect(refusalCode(state, form({ ...validForm, labels: { [id(6)]: 'Your name' } }))).toBe(
    'no error',
  )
})

it('refuses gallery settings that would render a different view than asked for', () => {
  const state = seed()
  expect(refusalCode(state, gallery({ ...validGallery, fit: 'fill' }))).toBe('invalid_presentation')
  expect(refusalCode(state, gallery({ ...validGallery, size: 'huge' }))).toBe(
    'invalid_presentation',
  )
  expect(refusalCode(state, gallery({ ...validGallery, extra: true }))).toBe('invalid_presentation')
  expect(
    refusalCode(
      state,
      gallery({ ...validGallery, showPropertyIds: [id(6), id(7), id(8), id(9), id(10)] }),
    ),
  ).toBe('invalid_presentation')
  expect(refusalCode(state, gallery({ ...validGallery, showPropertyIds: [id(6), id(6)] }))).toBe(
    'invalid_presentation',
  )
  // The gallery title is always shown, so asking for it again is refused.
  expect(refusalCode(state, gallery({ ...validGallery, showPropertyIds: [id(4)] }))).toBe(
    'invalid_presentation',
  )
  expect(
    refusalCode(deleted(state, id(7)), gallery({ ...validGallery, coverPropertyId: id(7) })),
  ).toBe('property_not_found')
})

it('refuses feed settings that name an order or a date it cannot use', () => {
  const state = seed()
  expect(refusalCode(state, feed({ ...validFeed, order: 'random' }))).toBe('invalid_presentation')
  expect(
    refusalCode(
      state,
      feed({ ...validFeed, showPropertyIds: [id(6), id(7), id(8), id(9), id(10)] }),
    ),
  ).toBe('invalid_presentation')
  expect(refusalCode(deleted(state, id(6)), feed({ ...validFeed, datePropertyId: id(6) }))).toBe(
    'property_not_found',
  )
})

it('refuses form settings that would ask for a field it cannot show', () => {
  const state = seed()
  const many = Array.from({ length: 101 }, (_, i) => id(1000 + i))
  expect(refusalCode(state, form({ ...validForm, fieldPropertyIds: many }))).toBe(
    'invalid_presentation',
  )
  expect(refusalCode(state, form({ ...validForm, fieldPropertyIds: [id(6), id(6)] }))).toBe(
    'invalid_presentation',
  )
  expect(refusalCode(state, form({ ...validForm, requiredPropertyIds: [id(7)] }))).toBe(
    'invalid_presentation',
  )
  // A form cannot ask for a computed property: there is nothing for the respondent to fill in.
  expect(refusalCode(state, form({ ...validForm, fieldPropertyIds: [id(10)] }))).toBe(
    'invalid_presentation',
  )
  expect(refusalCode(state, form({ ...validForm, thankYou: 'x'.repeat(2001) }))).toBe(
    'invalid_presentation',
  )
  expect(refusalCode(state, form({ ...validForm, publicLink: 'yes' }))).toBe('invalid_presentation')
  expect(refusalCode(state, form({ ...validForm, extra: true }))).toBe('invalid_presentation')
  expect(refusalCode(state, form({ ...validForm, labels: { [id(99)]: 'Gone' } }))).toBe(
    'property_not_found',
  )
})

it('keeps the title visible in the layouts that render it as the row heading', () => {
  const state = seed()
  const hiddenTitle = [id(6), id(7)]
  for (const layout of ['table', 'list', 'gallery', 'feed'] as const)
    expect(
      refusalCode(
        state,
        view(layout, {
          visiblePropertyIds: hiddenTitle,
          gallery: validGallery,
          feed: validFeed,
        } as unknown as Partial<ViewConfig>),
      ),
      layout,
    ).toBe('invalid_presentation')
  // A form is not one of them: the title is the form's own heading, not a visible column.
  expect(
    refusalCode(
      state,
      view('form', {
        visiblePropertyIds: hiddenTitle,
        ...withConfig('form', { ...validForm, fieldPropertyIds: [], requiredPropertyIds: [] }),
      }),
    ),
  ).toBe('no error')
})

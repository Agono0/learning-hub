import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  createProject,
  createProjectInputSchema,
  taskProjectSchema,
  updateProject,
  updateProjectInputSchema,
} from '../src/tasks/projects'

/**
 * The oracle: the three schemas this module used to export, kept verbatim. The
 * title is trimmed by a transform, so the comparison is not only acceptance: an
 * accepted input must parse to the same object, which is what proves the trim
 * still happens and that a patch omits the keys it was not given.
 */
const oracleProject = z.object({
  id: z.number().int().nonnegative(),
  title: z.string().max(200),
  notes: z.string().max(10_000).nullable(),
  backlogFlag: z.boolean(),
  color: z.string().max(40).nullable(),
  archivedAt: z.string().nullable(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
})

const oracleCreateInput = z.object({
  title: z.string().trim().min(1, 'A project needs a title').max(200),
  notes: z.string().max(10_000).nullable().optional(),
  backlogFlag: z.boolean().optional(),
  color: z.string().max(40).nullable().optional(),
})

const oracleUpdateInput = oracleCreateInput.partial()

const project = {
  id: 0,
  title: 'Algebra',
  notes: null,
  backlogFlag: false,
  color: null,
  archivedAt: null,
  createdAt: '2026-12-08T00:00:00.000Z',
  updatedAt: '2026-12-08T00:00:00.000Z',
}

const projectCases: { name: string; input: unknown }[] = [
  { name: 'a complete row', input: project },
  {
    name: 'a row with notes and a color',
    input: { ...project, notes: 'Chapters 1-4', color: 'sky' },
  },
  { name: 'a row with an empty title, which must parse', input: { ...project, title: '' } },
  { name: 'a row with a 201-character title', input: { ...project, title: 'x'.repeat(201) } },
  { name: 'a row with a 10001-character note', input: { ...project, notes: 'x'.repeat(10_001) } },
  { name: 'a row with a 41-character color', input: { ...project, color: 'x'.repeat(41) } },
  { name: 'a row in the backlog', input: { ...project, backlogFlag: true } },
  { name: 'a row with a non-boolean backlog flag', input: { ...project, backlogFlag: 'yes' } },
  { name: 'an archived row', input: { ...project, archivedAt: '2026-12-07T00:00:00.000Z' } },
  { name: 'a row with a numeric archivedAt', input: { ...project, archivedAt: 7 } },
  { name: 'a row with a negative id', input: { ...project, id: -1 } },
  { name: 'a row with a fractional id', input: { ...project, id: 1.5 } },
  { name: 'a row with no notes key', input: { ...project, notes: undefined } },
  { name: 'a row with an empty createdAt', input: { ...project, createdAt: '' } },
  { name: 'a row with an unknown key', input: { ...project, archived: true } },
  { name: 'a row that is not an object', input: 'Algebra' },
]

const createCases: { name: string; input: unknown }[] = [
  { name: 'a title alone', input: { title: 'Algebra' } },
  { name: 'a title with padding, which is trimmed', input: { title: '  Algebra  ' } },
  { name: 'a title of spaces', input: { title: '   ' } },
  { name: 'an empty title', input: { title: '' } },
  { name: 'a title of 200 characters', input: { title: 'x'.repeat(200) } },
  { name: 'a 201-character title', input: { title: 'x'.repeat(201) } },
  {
    name: 'a padded title that trims to 200 characters',
    input: { title: ` ${'x'.repeat(200)} ` },
  },
  { name: 'a numeric title', input: { title: 7 } },
  { name: 'no title', input: { notes: 'x' } },
  { name: 'notes as null', input: { title: 'Algebra', notes: null } },
  { name: 'a 10001-character note', input: { title: 'Algebra', notes: 'x'.repeat(10_001) } },
  { name: 'a backlog flag', input: { title: 'Algebra', backlogFlag: true } },
  { name: 'a non-boolean backlog flag', input: { title: 'Algebra', backlogFlag: 'yes' } },
  { name: 'a null color', input: { title: 'Algebra', color: null } },
  { name: 'a 41-character color', input: { title: 'Algebra', color: 'x'.repeat(41) } },
  { name: 'an unknown key', input: { title: 'Algebra', archived: true } },
  { name: 'not an object', input: ['Algebra'] },
]

const updateCases: { name: string; input: unknown }[] = [
  { name: 'an empty patch', input: {} },
  { name: 'a title patch with padding', input: { title: ' Geometry ' } },
  { name: 'a title patch of spaces', input: { title: '  ' } },
  { name: 'a notes patch', input: { notes: 'Chapters 5-8' } },
  { name: 'a notes patch that clears the notes', input: { notes: null } },
  { name: 'a color patch that clears the color', input: { color: null } },
  { name: 'a backlog patch', input: { backlogFlag: true } },
  { name: 'a non-boolean backlog patch', input: { backlogFlag: 'no' } },
  { name: 'a patch with an unknown key', input: { archived: true } },
  { name: 'a patch that is not an object', input: null },
]

function pathsOf(issues: readonly { path: readonly PropertyKey[] }[]): string {
  return issues.map((issue) => issue.path.map(String).join('.')).join('|')
}

describe('tasks/projects: the validators against the zod schemas they replaced', () => {
  it('agrees on every project row', () => {
    for (const { name, input } of projectCases) {
      const expected = oracleProject.safeParse(input)
      const actual = taskProjectSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('agrees on every create input, trim included', () => {
    for (const { name, input } of createCases) {
      const expected = oracleCreateInput.safeParse(input)
      const actual = createProjectInputSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('agrees on every update patch, including the keys it omits', () => {
    for (const { name, input } of updateCases) {
      const expected = oracleUpdateInput.safeParse(input)
      const actual = updateProjectInputSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('builds a draft from trimmed input and patches without inventing keys', () => {
    const created = createProject({ title: '  Algebra  ' }, '2026-12-08T00:00:00.000Z')
    expect(created).toEqual({
      id: 0,
      title: 'Algebra',
      notes: null,
      backlogFlag: false,
      color: null,
      archivedAt: null,
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
    })
    const patched = updateProject(created, { title: ' Geometry ' }, '2026-12-09T00:00:00.000Z')
    expect(patched.title).toBe('Geometry')
    expect(patched.notes).toBeNull()
    expect(patched.updatedAt).toBe('2026-12-09T00:00:00.000Z')
  })

  it('throws on a title of spaces and on a fractional id', () => {
    expect(() => createProjectInputSchema.parse({ title: '  ' })).toThrow()
    expect(() => taskProjectSchema.parse({ ...project, id: 1.5 })).toThrow()
  })
})

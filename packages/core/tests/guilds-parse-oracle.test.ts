/**
 * Oracle for the guild validators that stopped being zod.
 *
 * Both zod schemas are kept here verbatim as they stood on `main`, and every case is put through
 * both implementations: the same input must be accepted or refused, a refusal must name the same
 * fields in the same order, and an accepted input must produce the same object - which is what
 * proves the three `.default(...)` fields still fill in. Message text is not asserted, only that
 * each issue carries one.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { guildRoleSchema, guildSchema } from '../src/guilds/index'

const zodGuildRole = z.enum(['leader', 'officer', 'member'])

const zodGuild = z.object({
  id: z.number().int().positive(),
  name: z.string().min(2).max(30),
  tag: z.string().min(2).max(6),
  description: z.string().max(200).optional(),
  totalXp: z.number().int().nonnegative().default(0),
  level: z.number().int().positive().default(1),
  avatarEmoji: z.string().default('🛡️'),
})

const guild = {
  id: 7,
  name: 'Night Owls',
  tag: 'OWL',
  description: 'We study late.',
  totalXp: 4_200,
  level: 3,
  avatarEmoji: '🦉',
}

interface Outcome {
  ok: boolean
  data?: unknown
  paths?: string[]
  messages?: string[]
}

type SchemaLike = {
  safeParse(raw: unknown): {
    success: boolean
    data?: unknown
    error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }
  }
}

function outcome(schema: SchemaLike, raw: unknown): Outcome {
  const parsed = schema.safeParse(raw)
  if (parsed.success) return { ok: true, data: parsed.data }
  const issues = parsed.error?.issues ?? []
  return {
    ok: false,
    paths: issues.map((issue) => issue.path.join('.')),
    messages: issues.map((issue) => issue.message),
  }
}

function compare(name: string, zodSchema: SchemaLike, plainSchema: SchemaLike, raw: unknown): void {
  const expected = outcome(zodSchema, raw)
  const actual = outcome(plainSchema, raw)
  expect({ name, ok: actual.ok, paths: actual.paths }).toEqual({
    name,
    ok: expected.ok,
    paths: expected.paths,
  })
  if (expected.ok) {
    expect(actual.data).toEqual(expected.data)
  } else {
    for (const message of actual.messages ?? []) expect(message.length).toBeGreaterThan(0)
  }
}

describe('guild role oracle', () => {
  const cases: [string, unknown][] = [
    ['a leader', 'leader'],
    ['an officer', 'officer'],
    ['a member', 'member'],
    ['an unknown role', 'admin'],
    ['an empty string', ''],
    ['a number', 3],
    ['null', null],
  ]
  for (const [name, raw] of cases) {
    it(`agrees with zod on ${name}`, () => {
      compare(name, zodGuildRole, guildRoleSchema, raw)
    })
  }
})

describe('guild oracle', () => {
  const cases: [string, unknown][] = [
    ['a full guild', guild],
    ['no description', { ...guild, description: undefined }],
    ['a null description', { ...guild, description: null }],
    ['a description at 200 characters', { ...guild, description: 'x'.repeat(200) }],
    ['a description over 200', { ...guild, description: 'x'.repeat(201) }],
    ['a one character name', { ...guild, name: 'N' }],
    ['a name at 30 characters', { ...guild, name: 'x'.repeat(30) }],
    ['a name over 30', { ...guild, name: 'x'.repeat(31) }],
    ['a one character tag', { ...guild, tag: 'O' }],
    ['a tag over 6', { ...guild, tag: 'OWLSOWL' }],
    ['a zero id', { ...guild, id: 0 }],
    ['a fractional id', { ...guild, id: 1.5 }],
    ['no totalXp', { ...guild, totalXp: undefined }],
    ['a negative totalXp', { ...guild, totalXp: -1 }],
    ['a fractional totalXp', { ...guild, totalXp: 1.5 }],
    ['no level', { ...guild, level: undefined }],
    ['a zero level', { ...guild, level: 0 }],
    ['no avatar', { ...guild, avatarEmoji: undefined }],
    ['a numeric avatar', { ...guild, avatarEmoji: 5 }],
    ['an unknown key', { ...guild, tampered: true }],
    ['an array', [guild]],
    ['null', null],
  ]
  for (const [name, raw] of cases) {
    it(`agrees with zod on ${name}`, () => {
      compare(name, zodGuild, guildSchema, raw)
    })
  }

  it('fills the three defaults exactly as the schema did', () => {
    const parsed = guildSchema.parse({
      id: 7,
      name: 'Night Owls',
      tag: 'OWL',
    })
    expect(parsed).toEqual({
      id: 7,
      name: 'Night Owls',
      tag: 'OWL',
      totalXp: 0,
      level: 1,
      avatarEmoji: '🛡️',
    })
    expect('description' in parsed).toBe(false)
  })
})

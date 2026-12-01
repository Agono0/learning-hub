/**
 * GET /api/forms?databaseId= — forms on one database (the view menu list,
 * FFM-001). POST /api/forms — create a form (FFM-001 rule 1: exactly one
 * database). `properties` is the database's current property snapshot: the
 * tree has no database row/property persistence yet (bundle 5 contracts are
 * storage-free), so the builder supplies it and the form versions carry it
 * until that slice lands.
 */
import { z } from 'zod'
import { createForm, listFormsByDatabase } from '@learning-hub/db'
import { defaultFormSettings } from '@learning-hub/core/forms'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim, requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  databaseId: z.string().trim().min(1).max(200),
})

const propertySchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(200),
  type: z.string().min(1).max(40),
  config: z.record(z.string(), z.unknown()).default({}),
  position: z.string().max(100).default(''),
  deletedAt: z.number().nullable().default(null),
})

const bodySchema = z.object({
  databaseId: z.string().trim().min(1).max(200),
  workspaceId: z.string().trim().min(1).max(200),
  ownerId: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(300),
  description: z.string().max(5000).default(''),
  timezone: z.string().trim().min(1).max(60).default('UTC'),
  properties: z.array(propertySchema).max(200).default([]),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { databaseId } = readQuery(req, querySchema)
  return Response.json({ forms: listFormsByDatabase(databaseId) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { timezone, properties, ...input } = await readJson(req, bodySchema)
  assertClaim(principal, input.ownerId)
  // The property snapshot travels in settings so every later publish
  // versions it (FRS-006 rule 5 versions consent; FFM-008 versions fields).
  const form = createForm({
    ...input,
    settings: { ...defaultFormSettings(timezone), properties },
  })
  return Response.json(form, { status: 201 })
})

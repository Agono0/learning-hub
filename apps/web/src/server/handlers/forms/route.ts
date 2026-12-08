/**
 * GET /api/forms?databaseId=&q=&sort= — forms on one database (the view menu
 * list, FFM-001), as a place you search (FLS-001, spec 14.113).
 * POST /api/forms — create a form (FFM-001 rule 1: exactly one database).
 *
 * The search is the workspace's own normalization over the form's name and the
 * name of the page it lives on, and nothing else: a list search that read
 * response contents would be a permission question wearing a find box
 * (FLS-001 rule 2). `q` and `sort` are optional, so the old link keeps working
 * and opens the default order.
 *
 * `properties` on create is the database's current property snapshot: the tree
 * has no database row/property persistence yet (bundle 5 contracts are
 * storage-free), so the builder supplies it and the form versions carry it
 * until that slice lands.
 */
import { z } from 'zod'
import { createForm, listFormsForList } from '@learning-hub/db/repos/forms'
import {
  defaultFormSettings,
  matchesFormSearch,
  parseFormListSort,
  sortForms,
} from '@learning-hub/core/forms'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({
  databaseId: z.string().trim().min(1).max(200),
  // An over-long query is trimmed by the box long before it reaches here; the
  // cap is what stops a hand-built URL from making the server normalize a
  // megabyte of text.
  q: z.string().max(200).optional(),
  sort: z.string().max(40).optional(),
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
  requirePrincipal(req, { capability: 'content.read' })
  const { databaseId, q, sort } = readQuery(req, querySchema)
  const query = (q ?? '').trim()
  const order = parseFormListSort(sort)
  // The whole corpus is read, then searched and ordered in one place, so a
  // closed or archived form is still in the answer under its state (rule 3):
  // "did we ever have a form for that" is a search question too.
  const all = listFormsForList(databaseId)
  const matched = query.length === 0 ? all : all.filter((form) => matchesFormSearch(form, query))
  const forms = sortForms(matched, order)
  return Response.json({
    forms,
    // The box names the query it did not find (rule 6) and the count line says
    // how much of the corpus is showing, so the client never has to guess.
    query,
    sort: order,
    total: all.length,
    shown: forms.length,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const { timezone, properties, ...input } = await readJson(req, bodySchema)
  assertClaim(principal, input.ownerId, { required: true })
  // Creating a form writes into a workspace, so the caller needs a seat in the one it names. The
  // publish route already asks this same function, and an unseated caller it answers not-found
  // for; a create that accepted the same id would be a write into another workspace's data by
  // someone who is not a member of it, and the two routes would disagree about one rule.
  requireWorkspaceMember(principal, input.workspaceId)
  // The property snapshot travels in settings so every later publish
  // versions it (FRS-006 rule 5 versions consent; FFM-008 versions fields).
  const form = createForm({
    ...input,
    settings: { ...defaultFormSettings(timezone), properties },
  })
  return Response.json(form, { status: 201 })
})

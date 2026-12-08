/**
 * POST /api/databases/import?workspaceId=… — create a NEW database from a
 * Learning Hub JSON file (DBS-172) or a Trello board export (DBS-308). One
 * transaction: the database, properties, views and every row exist or nothing
 * does. Appending to an existing database stays on `databases/:id/import`.
 */
import { z } from 'zod'
import { importTransferDocument } from '@learning-hub/db/repos/database-transfer'
import {
  MAX_TRANSFER_CHARS,
  parseDatabaseJson,
  parseTrelloBoard,
} from '@learning-hub/core/databases/index'
import { newBlockId } from '@learning-hub/core/blocks/index'
import { readJson, withRoute } from '@/lib/api'
import { databaseAction, databaseScope } from '../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

/** The file is sent as a JSON string, so allow for escaping on top of its character cap. */
const MAX_TRANSFER_BODY_BYTES = MAX_TRANSFER_CHARS * 4 + 4096

const schema = z
  .object({
    kind: z.enum(['json', 'trello']),
    source: z.string().min(2).max(MAX_TRANSFER_CHARS),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  const workspaceId = databaseScope(req)
  const { kind, source } = await readJson(req, schema, { maxBytes: MAX_TRANSFER_BODY_BYTES })
  return databaseAction(() => {
    const doc = kind === 'json' ? parseDatabaseJson(source) : parseTrelloBoard(source, newBlockId)
    return Response.json(importTransferDocument(workspaceId, doc, kind), { status: 201 })
  })
})

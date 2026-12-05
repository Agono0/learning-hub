/**
 * System MCP tools — cross-cutting, already-shared capabilities that needed no
 * SQL migration: full-text search (repos/search), FSRS-6 status/optimizer
 * (repos/fsrs), the starter library, cloud sync, and the random quote
 * (repos/quotes).
 */
import { z } from 'zod'
import {
  db,
  executeCloudSync,
  getFsrsStatus,
  deleteQuote,
  getQuote,
  getRandomQuote,
  getStarterCatalogStatus,
  getSyncConfig,
  installStarterPack,
  optimizeAndPersistFsrs,
  searchAll,
  updateQuote,
} from '@learning-hub/db'
import { networkFetch } from '@learning-hub/ai-adapters'
import { json, tool, type RegisteredTool } from '../tool-kit'

export const systemTools: RegisteredTool[] = [
  tool(
    'search',
    'Full-text search (FTS5 with LIKE fallback) across notes, cards, lessons, highlights, and ideas.',
    {
      query: z.string().min(1).describe('Search query'),
      limit: z.number().int().min(1).max(100).default(24),
    },
    ({ query, limit }) => {
      const result = searchAll(db, query, limit)
      return json({ ok: true, count: result.hits.length, ...result })
    },
  ),
  tool(
    'fsrs_optimize',
    'Inspect FSRS-6 Log-Loss/RMSE calibration or optimize/reset personalized 21-parameter FSRS-6 weights globally or per deck.',
    {
      mode: z.enum(['status', 'optimize', 'reset']).default('status'),
      deckId: z.number().int().positive().optional(),
      reschedule: z.boolean().default(false),
    },
    async ({ mode, deckId, reschedule }) => {
      if (mode === 'status') {
        return json({ ok: true, ...getFsrsStatus({ deckId }) })
      }
      const res = await optimizeAndPersistFsrs({ mode, deckId, reschedule })
      return json({ ok: true, ...res })
    },
  ),
  tool(
    'starter_install',
    'List or install built-in offline starter courses (learning-how-to-learn, javascript-functions, sql-essentials) and curated quotes/mnemonics.',
    {
      action: z.enum(['list', 'install']).default('list'),
      courseSlugs: z.array(z.string()).optional(),
      seedCore: z.boolean().default(true),
    },
    ({ action, courseSlugs, seedCore }) => {
      if (action === 'list') {
        return json({ ok: true, ...getStarterCatalogStatus() })
      }
      const res = installStarterPack({ courseSlugs, seedCore })
      return json({ ok: true, ...res })
    },
  ),
  tool(
    'cloud_sync',
    'Inspect masked Cloud Sync status or run non-destructive Smart Merge sync (Dropbox, GitHub, Google Drive, WebDAV).',
    {
      action: z.enum(['status', 'test', 'pull', 'push', 'sync']).default('status'),
    },
    async ({ action }) => {
      if (action === 'status') {
        return json({ ok: true, sync: getSyncConfig({ maskSecrets: true }) })
      }
      try {
        const res = await executeCloudSync({ action, fetchFn: networkFetch })
        return json({ ...res, sync: getSyncConfig({ maskSecrets: true }) })
      } catch (err) {
        return json({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        })
      }
    },
  ),
  tool('quote_random', 'A random motivational quote (with its context).', {}, () => {
    const quote = getRandomQuote()
    return json({ quote: quote ?? null })
  }),
  tool(
    'quote_update',
    'Edit one of your own quotes, or hide or unhide any quote from the daily and random picks. Curated quotes accept only hidden.',
    {
      id: z.number().int().min(1),
      text: z.string().trim().min(3).optional(),
      author: z.string().trim().min(2).optional(),
      context: z.string().max(280).nullable().optional(),
      tags: z.array(z.string()).max(6).optional(),
      hidden: z.boolean().optional(),
    },
    ({ id, ...patch }) => {
      const existing = getQuote(id)
      if (!existing) return json({ ok: false, error: 'Quote not found' })
      const edits = [patch.text, patch.author, patch.context, patch.tags].some(
        (v) => v !== undefined,
      )
      if (!existing.isUserAdded && edits) {
        return json({ ok: false, error: 'Curated quotes cannot be edited. Hide them instead.' })
      }
      if (Object.values(patch).every((v) => v === undefined)) {
        return json({ ok: false, error: 'Nothing to change.' })
      }
      return json({ ok: true, quote: updateQuote(id, patch) })
    },
  ),
  tool(
    'quote_delete',
    'Delete one of your own quotes with its goal pins. Curated quotes cannot be deleted; hide them with quote_update.',
    { id: z.number().int().min(1) },
    ({ id }) => {
      const existing = getQuote(id)
      if (!existing) return json({ ok: false, error: 'Quote not found' })
      if (!existing.isUserAdded) {
        return json({ ok: false, error: 'Curated quotes cannot be deleted. Hide them instead.' })
      }
      return json({ ok: deleteQuote(id) })
    },
  ),
]

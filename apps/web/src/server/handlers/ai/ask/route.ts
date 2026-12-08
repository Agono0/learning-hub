/**
 * POST /api/ai/ask — ask the assistant about a set of search results (spec 09 COL-433).
 *
 * Body: { workspaceId, question, pages: [{ pageId, title }], locale? }
 *   200 { ok: true, answer, footer, pages }   the answer and the pages it read
 *   200 { ok: false, refused: 'nothing-readable', message }   a statement, no answer
 *   403 { ok: false, refused: 'left-workspace', message }     the membership reason
 *   400 needsSetup when no provider is configured (the app's usual AI fallback)
 *
 * The client sends the result set it is showing, and this route decides which of those pages may
 * be read by asking `pageAccessFor` (the resolver the page routes use, deny rows included) for each one. A page the asker cannot open is dropped before the
 * assistant ever sees it, and the footer is built from the same list that was sent to the model —
 * so an answer cannot be shown without the list of what it read.
 */
import { z } from 'zod'
import { principalLookup } from '@learning-hub/db/repos/owner-auth'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import { getStoredPage } from '@learning-hub/db/repos/pages'
import { roleRank } from '@learning-hub/core/access'
import { createAppTranslator } from '@/lib/app-translator'
import { searchContextFor, searchContextFooter } from '@learning-hub/core/ai/search-context'
import { aiErrorResponse, readJson, withRoute } from '@/lib/api'
import { AIUnavailableError, requireAI, type AIClient } from '@/lib/ai'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '@/server/handlers/pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['ai:invoke', 'content.edit'],
} as const

const schema = z
  .object({
    workspaceId: z.string().min(1).max(200),
    question: z.string().min(1).max(2000),
    pages: z
      .array(z.object({ pageId: z.string().min(1).max(200), title: z.string().max(500) }))
      .max(50),
    locale: z.string().max(20).optional(),
  })
  .strict()

/** How much of one page goes into the prompt: a result set is read, not dumped in whole. */
const PAGE_BUDGET = 4000

const SYSTEM = [
  'You answer a question using ONLY the pages provided below.',
  'Never use outside knowledge about the workspace, and never mention a page that is not listed.',
  'If the pages do not answer the question, say plainly that they do not.',
  'Answer in the language of the question. No preamble.',
].join(' ')

function localeFor(req: Request, asked?: string): string {
  if (asked) return asked
  const header = req.headers.get('accept-language') ?? ''
  return header.split(',')[0]?.trim() || 'en'
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.edit' })
  // A member session that may edit content still may not spend the workspace's AI credit.
  requirePrincipal(req, { allowMember: true, capability: 'ai:invoke' })
  const workspaceId = pageScope(req, 'content.edit')
  const body = await readJson(req, schema)
  const t = createAppTranslator(localeFor(req, body.locale), 'latn').t

  // Membership first: someone who has left is told that, not given a generic failure.
  const member = principalLookup().actorOwnsOrBelongs(principal.actorId, workspaceId)
  const context = searchContextFor({
    question: body.question,
    membershipEnded: !member,
    pages: body.pages.map((page) => {
      // A page that is not in this workspace throws rather than answering a role; for the
      // boundary that is simply "not readable", which is the same answer as no access.
      let readable = false
      try {
        const role = pageAccessFor({
          pageId: page.pageId,
          workspaceId,
          principalId: principal.actorId,
        })
        readable =
          typeof role !== 'string' &&
          role.role !== null &&
          roleRank(role.role) >= roleRank('viewer')
      } catch {
        readable = false
      }
      return { pageId: page.pageId, title: page.title, readable }
    }),
  })

  if (!context.ok) {
    return Response.json(
      {
        ok: false,
        refused: context.reason,
        message: t(context.messageKey),
        messageKey: context.messageKey,
      },
      { status: context.reason === 'left-workspace' ? 403 : 200 },
    )
  }

  // Only the pages that survived the boundary are read, and only they go into the prompt.
  const sources = context.pageIds.map((pageId) => {
    const { page, markdown } = getStoredPage(pageId, workspaceId)
    return { pageId, title: page.title, text: markdown.slice(0, PAGE_BUDGET) }
  })

  let ai: AIClient
  try {
    ai = await requireAI()
  } catch (error) {
    if (error instanceof AIUnavailableError) return aiErrorResponse(error)
    throw error
  }

  try {
    const answer = await ai.generateText({
      system: SYSTEM,
      prompt: [
        ...sources.map((source) => `# ${source.title}\n${source.text}`),
        `Question: ${body.question}`,
      ].join('\n\n'),
    })
    return Response.json({
      ok: true,
      answer,
      // Built from the same array the model was given, never from the full result set.
      footer: searchContextFooter(context),
      pages: context.titles,
    })
  } catch (error) {
    return aiErrorResponse(error)
  }
})

/**
 * /api/dialectic/arena/export?id= — one stored debate as a downloadable
 * Markdown record: the public transcript (the planted-fallacy answer key
 * never leaves the server) plus the stored ruling and score.
 * DIA-708: a debate previously had no export and no shareable record.
 */
import { z } from 'zod'
import { getDialecticDebate } from '@learning-hub/db/repos/dialectic'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const exportQuerySchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { id } = readQuery(req, exportQuerySchema)
  const debate = getDialecticDebate(id)
  if (!debate) throw new ApiError(404, 'Debate not found')

  const lines: string[] = []
  lines.push(`# Debate: ${debate.topic}`)
  lines.push('')
  lines.push(`- Thesis: ${debate.thesisAgentRole}`)
  lines.push(`- Antithesis: ${debate.antithesisAgentRole}`)
  lines.push(`- Created: ${debate.createdAt}`)
  lines.push('')
  lines.push('## Transcript')
  lines.push('')
  for (const turn of debate.transcript ?? []) {
    // `fallaciesFlagged` is the answer key; only the public fields export.
    lines.push(`**${turn.speakerName}** (${turn.timestamp})`)
    lines.push('')
    lines.push(turn.argumentText)
    lines.push('')
  }
  if (debate.learnerVerdict) {
    lines.push('## Ruling')
    lines.push('')
    lines.push(debate.learnerVerdict)
    lines.push('')
    lines.push(`Score: ${debate.learnerScore}/100`)
    lines.push('')
  }
  return new Response(lines.join('\n'), {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'content-disposition': `attachment; filename="debate-${id}.md"`,
    },
  })
})

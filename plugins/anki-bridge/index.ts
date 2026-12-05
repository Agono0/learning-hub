/**
 * anki-bridge — first-party plugin (core-only by the dependency rule).
 *
 * MCP tool `anki_format_tsv`: the agent supplies a deck name + card list and
 * gets back Anki-importable TSV (cloze syntax restored) via core's
 * `formatAnkiTxt`. Pair it with the app's own export for full-deck dumps.
 *
 * The tool's args arrive as `Record<string, unknown>` (McpToolHandler), so they are parsed here
 * before anything is built from them. The cards are converted to `DeckExportCard`
 * (`{ type, content, tags }`) rather than passed through as `{ front, back }`, which is the shape
 * `formatAnkiTxt` reads.
 */
import { definePlugin } from '@learning-hub/core/plugin'
import { formatAnkiTxt, type DeckExportInput } from '@learning-hub/core/anki-export'
import type { McpToolContribution } from '@learning-hub/core/plugin'
import { z } from 'zod'

const cardSchema = z.object({
  front: z.string().min(1),
  back: z.string().min(1),
  tags: z.array(z.string()).optional(),
})

const argsSchema = z.object({
  deckName: z.string().min(1),
  cards: z.array(cardSchema).min(1).max(500),
})

export default definePlugin({
  name: 'anki-bridge',
  version: '1.0.0',
  description: 'MCP tool: format a card list as Anki-importable TSV (cloze restored).',
  setup(ctx) {
    const tool: McpToolContribution = {
      name: 'anki_format_tsv',
      description:
        'Format a list of {front, back, tags?} cards plus a deck name into Anki-importable TSV text (cloze {{c1::…}} syntax preserved).',
      inputSchema: {
        deckName: z.string().min(1),
        cards: z.array(cardSchema).min(1).max(500),
      },
      handler: async (args) => {
        const parsed = argsSchema.parse(args)
        const deck: DeckExportInput = {
          name: parsed.deckName,
          cards: parsed.cards.map((card) => ({
            type: 'basic' as const,
            content: { basic: { front: card.front, back: card.back } },
            tags: card.tags,
          })),
        }
        return { content: [{ type: 'text', text: formatAnkiTxt(deck) }] }
      },
    }
    ctx.mcpTools.push(tool)
  },
})

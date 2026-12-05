/**
 * card-linter — first-party plugin (core-only).
 *
 * MCP tool `lint_card`: runs the Wozniak 20-rules linter over a pasted
 * question/answer pair so an agent can self-check cards it writes. CLI twin:
 * `lint-card "<front>" "<back>"`.
 *
 * Both entry points build the same `LintCardInput` (`{ type, content }`) through `cardInput`, so
 * the tool and the CLI command cannot drift apart again: they used to construct the card two
 * different ways, and only one of them matched what `lintCard` takes. Findings name the rule with
 * `ruleId`, which is the field `LintResult` carries.
 */
import { definePlugin } from '@learning-hub/core/plugin'
import { lintCard, type LintCardInput, type LintResult } from '@learning-hub/core/linter'
import type { McpToolContribution } from '@learning-hub/core/plugin'
import { z } from 'zod'

const argsSchema = z.object({
  front: z.string().min(1),
  back: z.string().min(1),
})

/** The one card shape both entry points lint. */
function cardInput(front: string, back: string): LintCardInput {
  return { type: 'basic', content: { basic: { front, back } } }
}

/** One finding per line, naming the rule by the field the result carries. */
function describe(issues: LintResult[]): string[] {
  return issues.map((issue) => `[${issue.severity}] ${issue.ruleId}: ${issue.message}`)
}

export default definePlugin({
  name: 'card-linter',
  version: '1.0.0',
  description: 'MCP + CLI: run the 20-rules card linter on a question/answer pair.',
  setup(ctx) {
    const tool: McpToolContribution = {
      name: 'lint_card',
      description:
        'Lint a flashcard (front/question text + back/answer text) against the 20 rules of card formulation. Returns issues with rule names and severity.',
      inputSchema: {
        front: z.string().min(1),
        back: z.string().min(1),
      },
      handler: async (args) => {
        const parsed = argsSchema.parse(args)
        const issues = lintCard(cardInput(parsed.front, parsed.back))
        const text =
          issues.length === 0 ? 'Clean — no rule violations found.' : describe(issues).join('\n')
        return { content: [{ type: 'text', text }] }
      },
    }
    ctx.mcpTools.push(tool)

    ctx.cliCommands.push({
      name: 'lint-card',
      description: 'lint a card: `lint-card "<front>" "<back>"`',
      run: (args) => {
        const [front, back] = args
        if (!front || !back) {
          console.log('usage: lint-card "<front>" "<back>"')
          return
        }
        const issues = lintCard(cardInput(front, back))
        if (issues.length === 0) {
          console.log('Clean — no rule violations found.')
        } else {
          for (const line of describe(issues)) console.log(line)
        }
      },
    })
  },
})

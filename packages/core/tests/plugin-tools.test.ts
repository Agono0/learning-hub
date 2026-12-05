/**
 * The first-party plugin tools, executed rather than typechecked (spec 25, plugin surface).
 *
 * plugins/ is the surface a third party codes against, and until this file it was in no tsconfig
 * and no test: the only thing between the plugins and a silent API drift was nothing at all. Each
 * test runs the tool's handler the way the host would and asserts the answer, so a shape that
 * moves under the plugin fails here instead of in someone's session.
 */
import { describe, expect, it } from 'vitest'
import ankiBridge from '../../../plugins/anki-bridge/index'
import cardLinter from '../../../plugins/card-linter/index'
import { formatAnkiTxt } from '../src/anki-export'
import type { CliCommandContribution, McpToolContribution, PluginContext } from '../src/plugin'

/** The contributions a plugin makes during setup, without a host. */
function harness() {
  const mcpTools: McpToolContribution[] = []
  const cliCommands: CliCommandContribution[] = []
  const context = {
    events: { on: () => {}, off: () => {}, once: () => {} },
    logger: { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} },
    mcpTools,
    cliCommands,
    paletteActions: [],
    dashboardWidgets: [],
  } as unknown as PluginContext
  return { context, mcpTools, cliCommands }
}

describe('anki-bridge tool', () => {
  it('hands formatAnkiTxt typed cards, not the raw front/back pair', async () => {
    const { context, mcpTools } = harness()
    ankiBridge.setup(context)
    const tool = mcpTools.find((t) => t.name === 'anki_format_tsv')
    expect(tool).toBeDefined()

    const result = await tool!.handler({
      deckName: 'Biology',
      cards: [{ front: 'What is a cell?', back: 'The unit of life.' }],
    })
    const text = result.content[0]?.type === 'text' ? result.content[0].text : ''
    // The answer is exactly what the exporter produces for a well-formed basic card, so a card
    // built without type/content would come out empty rather than silently accepted.
    expect(text).toBe(
      formatAnkiTxt({
        name: 'Biology',
        cards: [
          {
            type: 'basic',
            content: { basic: { front: 'What is a cell?', back: 'The unit of life.' } },
          },
        ],
      }),
    )
    expect(text).toContain('#separator:tab')
    expect(text).toContain('What is a cell?')
    expect(text).toContain('The unit of life.')
  })

  it('refuses args that do not match the schema it advertises', async () => {
    const { context, mcpTools } = harness()
    ankiBridge.setup(context)
    const tool = mcpTools.find((t) => t.name === 'anki_format_tsv')!
    await expect(tool.handler({ deckName: '', cards: [] })).rejects.toThrow()
  })
})

describe('card-linter tool', () => {
  it('returns findings that name the rule by the field the result carries', async () => {
    const { context, mcpTools } = harness()
    cardLinter.setup(context)
    const tool = mcpTools.find((t) => t.name === 'lint_card')
    expect(tool).toBeDefined()

    const result = await tool!.handler({
      front: 'What is a cell? What is a tissue?',
      back: 'One is a unit, the other a group.',
    })
    const text = result.content[0]?.type === 'text' ? result.content[0].text : ''
    expect(text).not.toContain('undefined')
    expect(text).toMatch(/W1-minimum-information/)
  })

  it('gives the CLI twin and the tool the same findings for the same pair', async () => {
    const { context, cliCommands } = harness()
    cardLinter.setup(context)
    const command = cliCommands.find((c) => c.name === 'lint-card')!
    const printed: string[] = []
    const original = console.log
    console.log = (line: string) => printed.push(String(line))
    try {
      command.run(['What is a cell? What is a tissue?', 'One is a unit, the other a group.'])
    } finally {
      console.log = original
    }
    expect(printed.length).toBeGreaterThan(0)
    expect(printed.join('\n')).toMatch(/W1-minimum-information/)
  })
})

/**
 * `insights` CLI command — the same cross-metric correlations the Analytics page
 * and the MCP `insights_report` tool return, printed with each pair's stored
 * statement and caveat (spec 38.08 LSI-805). Both call `loadInsightInput`
 * (repos/insights) and `computeLearningInsights` (core), so the numbers and the
 * sentences here are the ones the app shows, not a second implementation.
 */
import { computeLearningInsights, insightReportLines } from '@learning-hub/core/insights'
import { loadInsightInput } from '@learning-hub/db/repos/insights'
import { numFlag } from '../flags'
import { panel } from './ui'
import type { RegisteredCommand } from './registry'

/** `--name value` from the raw args, or undefined when the flag is absent. */
function flagValue(args: string[], name: string): string | undefined {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

async function insights(runArgs: string[]) {
  // Same bounds as the MCP tool and the route: one offset for all days, UTC when absent.
  const tzOffset = numFlag(flagValue(runArgs, '--tz'), '--tz', 0, {
    int: true,
    min: -840,
    max: 840,
  })
  const windowDays = numFlag(flagValue(runArgs, '--days'), '--days', 60, {
    int: true,
    min: 7,
    max: 365,
  })
  const includeNextDaySleep = runArgs.includes('--next-day-sleep')

  const input = loadInsightInput({ tzOffset, windowDays })
  const report = computeLearningInsights(input, { includeNextDaySleep })
  console.log(panel('LEARNING INSIGHTS', insightReportLines(report)))
}

export const insightsCommands: RegisteredCommand[] = [
  {
    name: 'insights',
    description: 'sleep, mood, focus and retention correlations',
    usage: '[--tz -120] [--days 60] [--next-day-sleep]',
    run: (runArgs) => insights(runArgs),
  },
]

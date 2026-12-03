/**
 * Learning HUB CLI — thin adapter over packages/core + packages/db. Agent C.
 *
 *   learning-hub capture "idea text"   # quick-capture into idea inbox
 *   learning-hub today                 # due cards, quests, quote
 *   learning-hub stats                 # retention, streak, XP, focus
 *   learning-hub review [limit]        # terminal review session
 *   learning-hub focus 25              # start a focus session
 *   learning-hub quote                 # random quote
 *
 * This file is ONLY the argv parser, the plugin merge, and dispatch. Every
 * command lives in ./commands/*.ts domain modules, each exporting a
 * RegisteredCommand[] group; the concatenation below preserves the
 * historical help-panel order 1:1. Plugins loaded from `plugins/` contribute
 * additional `cliCommands` entries at dispatch time, so
 * `learning-hub <plugin-command>` works without touching this file.
 */
import { FlagError } from './flags'
import { exit } from 'node:process'
import { getPluginContributions, loadPlugins, setPluginSourceStorage } from '@learning-hub/core'
import { createNodeSourceStorage } from '@learning-hub/core/node/plugin-source'

// The filesystem plugin scan is a Node capability: register it here, where the host is Node.
setPluginSourceStorage(createNodeSourceStorage())
import { helpLine, type RegisteredCommand } from './commands/registry'
import { panel } from './commands/ui'
import { captureCommands } from './commands/capture'
import { authCommands } from './commands/auth'
import { focusCommands } from './commands/focus-pomodoro'
import { exposureCommands } from './commands/exposure'
import { goalsCommands } from './commands/goals'
import { leaguesCommands } from './commands/leagues'
import { leaguesRemoteCommands } from './commands/leagues-remote'
import { notesCommands } from './commands/notes'
import { tasksReportCommands } from './commands/tasks-reports'
import { tasksCommands } from './commands/tasks'
import { tasksOrganizeCommands } from './commands/tasks-organize'
import { reviewCommands } from './commands/review'
import { systemCommands } from './commands/system'
import { todayStatsCommands } from './commands/today-stats'
import { insightsCommands } from './commands/insights'
import { workloadCommands } from './commands/workload'
import { readinessCommands } from './commands/readiness'
import { examPrepCommands } from './commands/exam-prep'
import { studySessionCommands } from './commands/study-session'
import { retrievalForgettingCommands } from './commands/retrieval-forgetting'
import { curriculumCommands } from './commands/curriculum'
import { habitsCommands, journalCommands, physioCommands } from './commands/lifestyle'
import { gktCommands, planCommands, readingCommands } from './commands/learning-path'
import { debateCommands, guildCommands, palaceCommands, worldCommands } from './commands/community'
import { audioCommands, gamesCommands } from './commands/telemetry-audio'
import {
  analogyCommands,
  apprenticeshipCommands,
  difficultyCommands,
  feynmanCommands,
  flexibilityCommands,
  generationCommands,
  interactivityCommands,
  invarianceCommands,
  metacognitionCommands,
  pretestCommands,
} from './commands/cognitive'
import {
  anchoredCommands,
  causalCommands,
  cerCommands,
  collaborativeCommands,
  contrastingCommands,
  cpsCommands,
  epistemicCommands,
  inquiryCommands,
  knowledgeSpaceCommands,
  modelInquiryCommands,
  pfCommands,
  piCommands,
  relearningCommands,
  rtCommands,
  skillsCommands,
  srlCommands,
  systemDynamicsCommands,
  thresholdCommands,
  zpdCommands,
} from './commands/advanced-learning'
import { prototypeExemplarCommands } from './commands/prototype-exemplar'
import { embodiedLearningCommands } from './commands/embodied-learning'
import { implementationIntentionCommands } from './commands/implementation-intentions'
import { feedbackCommands } from './commands/feedback'
import { shareChannelCommands } from './commands/share-channels'
import { cognitiveLoadCommands } from './commands/cognitive-load'
import { elaborativeInterrogationCommands } from './commands/elaborative-interrogation'
import { contextVariabilityCommands } from './commands/context-variability'
import { dualcodingCommands } from './commands/dualcoding'
import { interferenceCommands } from './commands/interference'

const rawArgs = process.argv.slice(2)
const scriptArgs =
  rawArgs[0] &&
  (rawArgs[0].endsWith('.ts') || rawArgs[0].endsWith('.js') || rawArgs[0].includes('index.'))
    ? rawArgs.slice(1)
    : rawArgs
const [cmd, ...args] = scriptArgs

// ─── Command registry ───────────────────────────────────────────────────────
//
// Built-ins as data + plugin contributions merged at dispatch time. With zero
// plugins the registry is exactly the historical switch: same commands, same
// order, same help panel (the group concatenation below preserves it 1:1).

const builtinCommands: RegisteredCommand[] = [
  ...captureCommands,
  ...authCommands,
  ...todayStatsCommands,
  ...insightsCommands,
  ...reviewCommands,
  ...focusCommands,
  ...systemCommands,
  ...curriculumCommands,
  ...workloadCommands,
  ...readinessCommands,
  ...examPrepCommands,
  ...studySessionCommands,
  ...retrievalForgettingCommands,
  ...exposureCommands,
  ...habitsCommands,
  ...journalCommands,
  ...physioCommands,
  ...readingCommands,
  ...planCommands,
  ...gktCommands,
  ...debateCommands,
  ...palaceCommands,
  ...worldCommands,
  ...guildCommands,
  ...audioCommands,
  ...gamesCommands,
  ...generationCommands,
  ...feynmanCommands,
  ...metacognitionCommands,
  ...difficultyCommands,
  ...pretestCommands,
  ...invarianceCommands,
  ...analogyCommands,
  ...apprenticeshipCommands,
  ...flexibilityCommands,
  ...interactivityCommands,
  ...skillsCommands,
  ...relearningCommands,
  ...srlCommands,
  ...epistemicCommands,
  ...causalCommands,
  ...thresholdCommands,
  ...zpdCommands,
  ...pfCommands,
  ...piCommands,
  ...inquiryCommands,
  ...rtCommands,
  ...cerCommands,
  ...anchoredCommands,
  ...contrastingCommands,
  ...collaborativeCommands,
  ...systemDynamicsCommands,
  ...modelInquiryCommands,
  ...prototypeExemplarCommands,
  ...embodiedLearningCommands,
  ...implementationIntentionCommands,
  ...feedbackCommands,
  ...shareChannelCommands,
  ...cognitiveLoadCommands,
  ...elaborativeInterrogationCommands,
  ...interferenceCommands,
  ...contextVariabilityCommands,
  ...dualcodingCommands,
  ...knowledgeSpaceCommands,
  ...cpsCommands,
  // New domain commands over the shared repos (commands/goals.ts, commands/notes.ts)
  ...goalsCommands,
  ...leaguesCommands,
  ...tasksReportCommands,
  ...leaguesRemoteCommands,
  ...notesCommands,
  ...tasksCommands,
  ...tasksOrganizeCommands,
]

async function main() {
  // stdout is reserved for command output (--json is parsed by callers): plugin loggers use
  // console.info/debug, so send those to stderr like the loaded-plugins line below.
  console.info = console.error
  console.debug = console.error
  // Plugins first: their commands join the registry before dispatch.
  const plugins = await loadPlugins(['plugins'])
  const { cliCommands: pluginCommands } = getPluginContributions()
  if (plugins.length > 0) {
    console.error(
      `Loaded ${plugins.length} plugin(s): ${plugins.map((p) => `${p.plugin.name}@${p.plugin.version}`).join(', ')}`,
    )
  }
  const commands: RegisteredCommand[] = [...builtinCommands, ...pluginCommands]

  const selected = commands.find((c) => c.name === cmd)
  if (selected) {
    await selected.run(args)
    return
  }
  console.log(
    panel(
      'learning-hub',
      commands.map((p) => helpLine(p)),
    ),
  )
}

main()
  .catch((err) => {
    // A bad flag value is a usage error: one line, exit 2, no stack trace.
    if (err instanceof FlagError) {
      console.error(`error: ${err.message}`)
      exit(2)
    }
    // Expected domain errors (bad input, missing row) are one line, not a stack trace.
    if (
      err instanceof Error &&
      (err.name === 'ValidationError' || err.name === 'CardNotFoundError')
    ) {
      console.error(`error: ${err.message}`)
      exit(1)
    }
    console.error(err)
    exit(1)
  })
  .then(() => {
    // keep long-running commands (focus) alive; exit otherwise
    if (cmd !== 'focus' || args[0] === 'load') exit(process.exitCode ?? 0)
  })

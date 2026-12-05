/**
 * What a start says about the device it starts on (spec 08 file 27, AMB-2704).
 *
 * `@learning-hub/core/focus/start/degraded-start` owns the decision and the words; this file owns
 * the reading: which of the problems the rule knows about are true right now. It is separate from
 * the component so the mapping can be tested without a browser, and so the one place that touches
 * the audio graph at start is one function.
 *
 * One of the five problems has no producer in this tree, and that is said here rather than faked:
 * the focus scene is a settings-driven panel (FocusScenePanel) with no module that can reject, so
 * `scene-failed` is never reported. Its copy stays in the lane so the screen that gains a scene
 * loader has something true to say.
 */
import type { StartProblem } from '@learning-hub/core/focus/start/degraded-start'
import { getSharedAudioContext } from './audio-graph'

export interface StartEnvironment {
  /** `navigator.onLine` is not false. */
  online: boolean
  /** The plan query is still pending. */
  planLoading: boolean
  /** The shared audio graph: running, waiting for a tap, or it could not be built. */
  audio: 'running' | 'suspended' | 'failed'
  /** The device reports itself silent and no allowance was granted for this session. */
  deviceSilent: boolean
}

/** AMB-2704 rule 2: the problems the rule is asked about, from what the device answered. */
export function startProblems(env: StartEnvironment): StartProblem[] {
  const problems: StartProblem[] = []
  if (!env.online) problems.push('offline')
  if (env.deviceSilent || env.audio === 'suspended') problems.push('audio-blocked')
  if (env.audio === 'failed') problems.push('audio-failed')
  if (env.planLoading) problems.push('planner-loading')
  return problems
}

/**
 * Reads the device once, at the moment Start is pressed. Building the graph here is deliberate:
 * the press is the gesture that lets a browser start audio, so the answer is the state the
 * session will really run in, not a guess made on mount.
 */
export async function probeStartEnvironment(input: {
  planLoading: boolean
  deviceSilent: boolean
}): Promise<StartProblem[]> {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false
  let audio: StartEnvironment['audio'] = 'running'
  try {
    const context = await getSharedAudioContext()
    if (context.state === 'suspended') audio = 'suspended'
    else if (context.state === 'closed') audio = 'failed'
  } catch {
    audio = 'failed'
  }
  return startProblems({
    online,
    planLoading: input.planLoading,
    audio,
    deviceSilent: input.deviceSilent,
  })
}

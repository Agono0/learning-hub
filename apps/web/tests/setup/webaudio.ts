/**
 * Web Audio for the DOM project.
 *
 * `happy-dom` ships an `AudioContext` whose surface is partial: there is no
 * `createDynamicsCompressor`, and its `AudioParam`s carry `value` but none of the automation
 * methods. Mounting any page that builds the shared graph (`apps/web/src/lib/audio-graph.ts`,
 * `apps/web/src/lib/ambient-engine.ts`) therefore throws inside the page's sound code, and
 * because that code runs in a promise the assertions still pass while the rejection goes
 * unhandled. The first DOM test for a sound page looks like it is failing when it is not.
 *
 * So the missing surface is filled in once here instead of in every test that mounts a page
 * that makes a sound. What happy-dom provides is left alone where it is complete; only a
 * context missing the limiter, or a param missing automation, is replaced. A test that wants
 * to control the graph itself still mocks `@/lib/audio-graph` or stubs `AudioContext`, as the
 * existing focus tests do.
 *
 * The surface below is the smallest one that makes a real graph constructible:
 *
 *   - `AudioParam`: `value` plus `setValueAtTime`, `cancelScheduledValues`,
 *     `linearRampToValueAtTime`, `exponentialRampToValueAtTime`, `setTargetAtTime`,
 *     `cancelAndHoldAtTime` - each returns the param, as the platform does.
 *   - nodes: `gain`, `connect`/`disconnect`, and for the limiter the five params the graph
 *     sets (`threshold`, `knee`, `ratio`, `attack`, `release`).
 *   - the context: `currentTime`, `sampleRate`, `state`, `destination`, `resume`, `suspend`,
 *     `close`, and the factories the graph and the ambient engine call.
 *
 * It does not attempt to model audio: no scheduling, no rendering, no clock that advances.
 * A test that asserts on sound has to fake the graph, because this mock is here to keep a
 * page mountable, not to make a noise.
 */

type Param = AudioParam

function makeParam(value = 0): Param {
  const param = {
    value,
    defaultValue: value,
    minValue: -3.4028235e38,
    maxValue: 3.4028235e38,
    automationRate: 'a-rate',
    setValueAtTime(next: number) {
      param.value = next
      return param
    },
    linearRampToValueAtTime(next: number) {
      param.value = next
      return param
    },
    exponentialRampToValueAtTime(next: number) {
      param.value = next
      return param
    },
    setTargetAtTime() {
      return param
    },
    cancelScheduledValues() {
      return param
    },
    cancelAndHoldAtTime() {
      return param
    },
  }
  return param as unknown as Param
}

function makeNode(extra: Record<string, unknown> = {}) {
  return {
    connect<T>(target: T) {
      return target
    },
    disconnect() {},
    ...extra,
  }
}

/** A context complete enough to construct the shared graph, and nothing more. */
export class CompleteAudioContext {
  currentTime = 0
  sampleRate = 48_000
  state: AudioContextState = 'running'
  baseLatency = 0
  outputLatency = 0
  readonly destination = makeNode()
  readonly listener = {}

  createGain() {
    return makeNode({ gain: makeParam(1) })
  }

  createDynamicsCompressor() {
    return makeNode({
      threshold: makeParam(-24),
      knee: makeParam(30),
      ratio: makeParam(12),
      attack: makeParam(0.003),
      release: makeParam(0.25),
      reduction: 0,
    })
  }

  createOscillator() {
    return makeNode({
      type: 'sine',
      frequency: makeParam(440),
      detune: makeParam(0),
      start() {},
      stop() {},
    })
  }

  createBufferSource() {
    return makeNode({
      buffer: null,
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      playbackRate: makeParam(1),
      start() {},
      stop() {},
      onended: null,
    })
  }

  createBuffer(channels: number, length: number) {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return {
      numberOfChannels: channels,
      length,
      duration: length / this.sampleRate,
      sampleRate: this.sampleRate,
      getChannelData: (index: number) => data[index],
      copyFromChannel: () => {},
      copyToChannel: () => {},
    }
  }

  createAnalyser() {
    return makeNode({
      fftSize: 2048,
      frequencyBinCount: 1024,
      getByteFrequencyData: () => {},
      getFloatTimeDomainData: () => {},
    })
  }

  createStereoPanner() {
    return makeNode({ pan: makeParam(0) })
  }

  createBiquadFilter() {
    return makeNode({
      type: 'lowpass',
      frequency: makeParam(350),
      Q: makeParam(1),
      gain: makeParam(0),
    })
  }

  async resume() {
    this.state = 'running'
  }

  async suspend() {
    this.state = 'suspended'
  }

  async close() {
    this.state = 'closed'
  }

  addEventListener() {}
  removeEventListener() {}
}

/**
 * Installs the complete context when the one the document provides cannot build the graph.
 * Idempotent, so a file that calls it directly and the setup file both stay safe.
 */
export function installWebAudio(): void {
  const g = globalThis as unknown as {
    AudioContext?: new () => unknown
    webkitAudioContext?: new () => unknown
  }
  const existing = g.AudioContext
  if (existing) {
    const probe = new existing() as { createDynamicsCompressor?: unknown }
    const gain = (
      probe as { createGain?: () => { gain?: { setValueAtTime?: unknown } } }
    ).createGain?.()
    if (
      typeof probe.createDynamicsCompressor === 'function' &&
      typeof gain?.gain?.setValueAtTime === 'function'
    ) {
      return
    }
  }
  g.AudioContext = CompleteAudioContext as unknown as new () => unknown
  g.webkitAudioContext = g.AudioContext
  const w = globalThis as unknown as { window?: Record<string, unknown> }
  if (w.window) {
    w.window.AudioContext = g.AudioContext
    w.window.webkitAudioContext = g.AudioContext
  }
}

installWebAudio()

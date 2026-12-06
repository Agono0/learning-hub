'use client'

/**
 * Audio session and interruption handling (AMB-104, AMB-2000..2003).
 *
 * One session object owns the lifecycle of the ambient mixer on the scene
 * screen and focus page:
 *
 * - No autoplay: audio only ever starts from `startFromGesture` (rule 1;
 *   a scene opened by a deep link shows a play button, SceneAudioControl).
 * - Background tab: on hidden, audio pauses unless the user enabled
 *   background audio (ambient.background-audio setting, rule 2); the focus
 *   timer is independent and keeps running either way.
 * - Interruptions: when the shared AudioContext drops to 'suspended'
 *   without us asking (call, other app, lock screen), the session marks
 *   itself paused and resumes only on the user's return or tap (rule 3).
 * - Resume never blasts: every (re)start ramps the bus from zero over
 *   RESUME_RAMP_MS = 400 ms (rule 4).
 * - No focus fights: after MAX_AUTO_RESUMES = 2 failed resume attempts the
 *   session goes to 'blocked' and shows a resume button instead of
 *   retrying in a loop (rule 7).
 *
 * The class is DOM-free: the browser wiring (document.visibilitychange,
 * AudioContext.statechange) is injected as adapters, which keeps the state
 * machine unit-testable without jsdom.
 */

import { type MixerState } from '@learning-hub/core/audio/mixer'

export const RESUME_RAMP_MS = 400
export const MAX_AUTO_RESUMES = 2

export type AudioSessionEvent = 'audio.started' | 'audio.paused' | 'audio.resumed' | 'audio.failed'

export type AudioSessionStatus = 'idle' | 'playing' | 'paused' | 'blocked'

export interface AudioSessionAdapters {
  /** Resume (or create) the shared AudioContext. Must be gesture-safe. */
  resumeContext(): Promise<void>
  /** Suspend the shared AudioContext (pauses every node at once). */
  suspendContext(): Promise<void>
  /** Apply a mixer state to the engine, ramping the bus over fadeMs. */
  applyMixer(state: MixerState, fadeMs?: number): Promise<void>
  /** Subscribe to tab visibility; returns an unsubscribe. */
  onVisibilityChange(listener: (hidden: boolean) => void): () => void
  /**
   * Subscribe to unexpected context suspensions (interruptions). The
   * adapter must NOT fire for suspensions the session itself requested.
   */
  onInterruption(listener: () => void): () => void
  /** Reads the ambient.background-audio setting (rule 2). */
  isBackgroundAudioEnabled(): boolean
  /** Client event sink: audio.started / paused / resumed / failed. */
  emit?(event: AudioSessionEvent): void
  /** Status change hook so UI controls can render the current state. */
  onStatusChange?(status: AudioSessionStatus): void
}

export class AudioSession {
  private statusValue: AudioSessionStatus = 'idle'
  private lastMixer: MixerState | null = null
  private failedResumes = 0
  /** True while we intentionally hold the context suspended (hidden tab). */
  private suspendedByUs = false
  private readonly unsubscribers: (() => void)[] = []

  constructor(private readonly adapters: AudioSessionAdapters) {
    this.unsubscribers.push(
      adapters.onVisibilityChange((hidden) => void this.handleVisibility(hidden)),
      adapters.onInterruption(() => void this.handleInterruption()),
    )
  }

  get status(): AudioSessionStatus {
    return this.statusValue
  }

  private setStatus(next: AudioSessionStatus): void {
    if (this.statusValue === next) return
    this.statusValue = next
    this.adapters.onStatusChange?.(next)
  }

  /** The mixer state the session will restore on resume, if any. */
  get mixer(): MixerState | null {
    return this.lastMixer
  }

  /**
   * Starts audio from a user gesture (rule 1). The context is created once
   * per session and reused (rule 5: getSharedAudioContext in the adapter),
   * and the first apply ramps from zero so a deep-linked scene with a saved
   * loud mixer never blasts (rule 4).
   */
  async startFromGesture(mixer: MixerState): Promise<void> {
    this.lastMixer = mixer
    try {
      await this.adapters.resumeContext()
      this.suspendedByUs = false
      // Ramp from zero: apply a silent master first, then the real state
      // with the resume ramp. Starting louder than the user's cap is
      // impossible because the engine re-applies its safety caps.
      await this.adapters.applyMixer({ ...mixer, masterVolume: 0 }, 0)
      await this.adapters.applyMixer(mixer, RESUME_RAMP_MS)
      this.setStatus('playing')
      this.failedResumes = 0
      this.adapters.emit?.('audio.started')
    } catch {
      this.setStatus('blocked')
      this.adapters.emit?.('audio.failed')
    }
  }

  /** Explicit pause (user tapped pause). Kept state for a later resume. */
  async pause(): Promise<void> {
    if (this.statusValue !== 'playing') return
    this.suspendedByUs = true
    await this.adapters.suspendContext()
    this.setStatus('paused')
    this.adapters.emit?.('audio.paused')
  }

  /**
   * Resume from a gesture (button tap or app return). Ramps from zero over
   * 400 ms (rule 4) and resets the failure counter on success.
   */
  async resumeFromGesture(): Promise<void> {
    if (!this.lastMixer) return
    await this.tryResume()
  }

  /** Tears down listeners; the engine itself is owned by its singleton. */
  dispose(): void {
    for (const off of this.unsubscribers.splice(0)) off()
  }

  private async handleVisibility(hidden: boolean): Promise<void> {
    if (hidden) {
      if (this.statusValue === 'playing' && !this.adapters.isBackgroundAudioEnabled()) {
        // Rule 2: pause the audio but not the session timer (the timer
        // lives outside the audio session and keeps running).
        this.suspendedByUs = true
        await this.adapters.suspendContext()
        this.setStatus('paused')
        this.adapters.emit?.('audio.paused')
      }
      return
    }
    // Back visible: if we paused only because the tab hid, the user's
    // return counts as the resume trigger (rule 3: "when the user returns
    // or taps resume").
    if (this.statusValue === 'paused' && this.suspendedByUs && this.lastMixer) {
      await this.tryResume()
    }
  }

  private async handleInterruption(): Promise<void> {
    if (this.statusValue !== 'playing') return
    // Another app took audio focus: pause and wait for the user (rule 3).
    this.setStatus('paused')
    this.adapters.emit?.('audio.paused')
    // A warm resume is attempted when the user returns (visibility) or
    // taps resume; never in a tight loop here (rule 7).
  }

  private async tryResume(): Promise<void> {
    const mixer = this.lastMixer
    if (!mixer) return
    try {
      await this.adapters.resumeContext()
      this.suspendedByUs = false
      await this.adapters.applyMixer({ ...mixer, masterVolume: 0 }, 0)
      await this.adapters.applyMixer(mixer, RESUME_RAMP_MS)
      this.setStatus('playing')
      this.failedResumes = 0
      this.adapters.emit?.('audio.resumed')
    } catch {
      this.failedResumes += 1
      this.adapters.emit?.('audio.failed')
      if (this.failedResumes >= MAX_AUTO_RESUMES) {
        // Rule 7: stop trying; the UI shows a resume button in 'blocked'.
        this.setStatus('blocked')
      }
    }
  }
}

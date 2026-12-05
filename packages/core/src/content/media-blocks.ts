/**
 * Image and audio blocks (spec 20.11 LMS-122, LMS-123).
 *
 * An image carries an alternative text that is required, capped at three
 * hundred characters, so a lesson is readable without the picture. The only way
 * to leave it empty is the decorative checkbox. A caption is optional and
 * follows its own direction, and an alternative text repeated in the caption is
 * warned about once. A missing file renders a placeholder with the alternative
 * text visible, and an image is never stretched beyond its own pixels.
 *
 * An audio block carries a title and either a transcript or a ticked box saying
 * there is none; a block with neither is refused with the block named. The
 * player never autoplays, and a missing file still shows the title and the
 * transcript, so the lesson reads.
 *
 * Pure: the caller stores the block and the media.
 */

export const ALT_MAX = 300
export const TRANSCRIPT_MAX = 20000

export interface ImageBlockInput {
  id: string
  assetId: string
  alt: string
  decorative?: boolean
  caption?: string
  width?: number
  height?: number
  maxWidth?: number
}

export type MediaRefusal =
  | { kind: 'alt-required'; blockId: string }
  | { kind: 'alt-too-long'; blockId: string; length: number }
  | { kind: 'asset-required'; blockId: string }
  | { kind: 'transcript-or-none'; blockId: string }
  | { kind: 'transcript-too-long'; blockId: string; length: number }
  | { kind: 'title-required'; blockId: string }

export function checkImage(input: ImageBlockInput): MediaRefusal | null {
  if (!input.assetId) return { kind: 'asset-required', blockId: input.id }
  if (input.decorative) return null
  if (input.alt.trim() === '') return { kind: 'alt-required', blockId: input.id }
  if (input.alt.length > ALT_MAX)
    return { kind: 'alt-too-long', blockId: input.id, length: input.alt.length }
  return null
}

/** The alternative text is not repeated in the caption, and the editor warns once. */
export function repeatedAlt(input: { alt: string; caption?: string }): boolean {
  return (
    Boolean(input.caption) && input.alt.trim() !== '' && input.alt.trim() === input.caption!.trim()
  )
}

export const REPEATED_ALT_WARNING: Record<'en' | 'ar', string> = {
  en: 'The caption repeats the alternative text. Say something new in one of them.',
  ar: 'التعليق يكرّر النص البديل. اكتب شيئًا مختلفًا في أحدهما.',
}

/** Sized by a stated maximum and never stretched beyond its own pixels. */
export function renderedWidth(input: { width: number; maxWidth: number }): number {
  return Math.min(input.width, input.maxWidth)
}

export interface ImageRender {
  kind: 'image' | 'placeholder'
  alt: string
  caption?: string
  /** True when the file is missing, so the placeholder shows the words. */
  missing: boolean
}

export function renderImage(input: ImageBlockInput & { filePresent: boolean }): ImageRender {
  return {
    kind: input.filePresent ? 'image' : 'placeholder',
    alt: input.decorative ? '' : input.alt,
    caption: input.caption,
    missing: !input.filePresent,
  }
}

export interface AudioBlockInput {
  id: string
  assetId: string
  title: string
  transcript?: string
  noTranscript?: boolean
}

export function checkAudio(input: AudioBlockInput): MediaRefusal | null {
  if (!input.assetId) return { kind: 'asset-required', blockId: input.id }
  if (input.title.trim() === '') return { kind: 'title-required', blockId: input.id }
  const hasTranscript = Boolean(input.transcript && input.transcript.trim() !== '')
  if (!hasTranscript && !input.noTranscript)
    return { kind: 'transcript-or-none', blockId: input.id }
  if ((input.transcript?.length ?? 0) > TRANSCRIPT_MAX) {
    return { kind: 'transcript-too-long', blockId: input.id, length: input.transcript!.length }
  }
  return null
}

/** The player never autoplays; this is the only autoplay value the player accepts. */
export function autoplay(): false {
  return false
}

export const NO_TRANSCRIPT_LINE: Record<'en' | 'ar', string> = {
  en: 'This recording has no transcript.',
  ar: 'هذا التسجيل لا يحتوي على نص.',
}

export interface AudioRender {
  kind: 'audio' | 'placeholder'
  title: string
  transcript: string | null
  noTranscriptLine: string | null
  missing: boolean
}

export function renderAudio(
  input: AudioBlockInput & { filePresent: boolean; locale?: 'en' | 'ar' },
): AudioRender {
  const locale = input.locale ?? 'en'
  const transcript = input.transcript && input.transcript.trim() !== '' ? input.transcript : null
  return {
    kind: input.filePresent ? 'audio' : 'placeholder',
    title: input.title,
    transcript,
    noTranscriptLine: transcript === null && input.noTranscript ? NO_TRANSCRIPT_LINE[locale] : null,
    missing: !input.filePresent,
  }
}

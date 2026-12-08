'use client'

/**
 * Live-preview block editor (PR-A, lane 34 editor core).
 *
 * Markdown is the source of truth. The document is cut into segments
 * (`splitSegments`); the segment that holds the caret is a native <textarea>
 * showing raw Markdown, every other segment is drawn by `SegmentView`. A native
 * textarea keeps IME composition, caret movement, selection and RTL text correct
 * with no custom input layer. The caret is one document offset, so a segment
 * split or merge (typing a blank line, Backspace at a block start) keeps the
 * caret in place.
 *
 * Other lanes plug in through `contract.ts` only: renderers and trigger handlers.
 */

import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  createHistory,
  currentEntry,
  detectTrigger,
  HISTORY_LIMIT,
  listEnter,
  pushHistory,
  redoHistory,
  replaceCurrent,
  replaceRange,
  segmentIndexAt,
  splitSegments,
  parseToggle,
  takeBlockIdToken,
  textDirection,
  toggleWrap,
  undoHistory,
  type HistoryEntry,
  type HistoryState,
  type TriggerMatch,
} from '@learning-hub/core/blocks/index'
import { useStoredSetting } from '@/lib/settings-store'
import { caretRect } from './caret'
import { SegmentView } from './SegmentView'
import { RefHandlersContext, DigitDisplayContext } from './RefHandlersContext'
import { useEditorPrefs } from '@/lib/editor-prefs-store'
import type { LivePreviewEditorProps, LocalUndoStep, TriggerEvent } from './contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'

const FORWARDED_KEYS = new Set(['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape'])
/** Typing inside this window, in one segment, folds into a single undo step. */
const COALESCE_MS = 700

/** The block's own `^ID` token when it has one, else its position in the document at this step. */
function blockIdOf(text: string, index: number): string {
  for (const line of text.split('\n')) {
    const id = takeBlockIdToken(line).id
    if (id) return id
  }
  return `block-${index}`
}

export function LivePreviewEditor(props: LivePreviewEditorProps) {
  const { prefs } = useEditorPrefs()
  return (
    <RefHandlersContext.Provider value={props.refs ?? null}>
      <DigitDisplayContext.Provider value={prefs.digits}>
        <LivePreviewEditorInner {...props} />
      </DigitDisplayContext.Provider>
    </RefHandlersContext.Provider>
  )
}

function LivePreviewEditorInner(props: LivePreviewEditorProps) {
  const { value, onChange, readOnly = false, renderers, id, label } = props
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const segments = useMemo(() => splitSegments(value), [value])
  const toggleOrdinals = useMemo(() => {
    const seen = new Map<string, number>()
    const out = new Map<number, number>()
    for (const seg of segments) {
      if (seg.kind !== 'toggle') continue
      const title = (parseToggle(seg.text)?.title ?? '').trim().toLowerCase()
      out.set(seg.index, seen.get(title) ?? 0)
      seen.set(title, (seen.get(title) ?? 0) + 1)
    }
    return out
  }, [segments])
  const [caret, setCaret] = useState(0)
  const composing = useRef(false)
  const areaRef = useRef<HTMLTextAreaElement | null>(null)
  const pendingCaret = useRef<number | null>(null)
  const openTrigger = useRef<TriggerMatch | null>(null)
  const dismissedAt = useRef<number | null>(null)
  const valueRef = useRef(value)
  valueRef.current = value
  const caretRef = useRef(0)
  caretRef.current = caret
  const eventRef = useRef<TriggerEvent | null>(null)
  const scrollPending = useRef(false)
  const lastReported = useRef<number | null>(null)
  const [, bump] = useState(0)
  const history = useRef<HistoryState>(createHistory(value, 0))
  const historyAt = useRef(0)
  const applying = useRef(false)
  // Local-step reporting for a co-editing host: the id of the step being reported, the history
  // state before each step (so `undoTo` can put the document back), and a readOnly the imperative
  // handle can read without capturing the first render's props.
  const stepSeq = useRef(0)
  const stepId = useRef<string | null>(null)
  const stepsBefore = useRef<Map<string, HistoryState>>(new Map())
  const readOnlyRef = useRef(readOnly)
  readOnlyRef.current = readOnly

  const activeIndex = segmentIndexAt(segments, Math.min(caret, value.length))
  const active = segments[activeIndex]
  const activeStartRef = useRef(0)
  activeStartRef.current = active?.start ?? 0

  const fallbackDir = props.dir === 'ltr' || props.dir === 'rtl' ? props.dir : null
  const dirOf = (text: string): 'ltr' | 'rtl' => textDirection(text) ?? fallbackDir ?? 'ltr'

  useImperativeHandle(
    props.editorRef,
    () => ({
      scrollToOffset: (from: number) => {
        const at = Math.max(0, Math.min(from, valueRef.current.length))
        pendingCaret.current = at
        scrollPending.current = true
        setCaret(at)
        bump((n) => n + 1)
      },
      undoTo: (entryId: string) => {
        if (readOnlyRef.current) return false
        const prior = stepsBefore.current.get(entryId)
        if (!prior) return false
        history.current = prior
        historyAt.current = 0
        stepId.current = null
        applyEntry(currentEntry(prior))
        return true
      },
      getSelection: () => {
        const el = areaRef.current
        if (!el || el.selectionStart === el.selectionEnd) return null
        return {
          start: activeStartRef.current + el.selectionStart,
          end: activeStartRef.current + el.selectionEnd,
        }
      },
    }),
    [],
  )

  useEffect(() => {
    if (lastReported.current === caret) return
    lastReported.current = caret
    props.onCaretChange?.(caret)
  })

  // Put the real caret into the active textarea after any structural change.
  useLayoutEffect(() => {
    const el = areaRef.current
    if (!el || !active) return
    const want = pendingCaret.current
    if (want !== null) {
      pendingCaret.current = null
      const at = Math.max(0, Math.min(want - active.start, el.value.length))
      el.focus()
      el.setSelectionRange(at, at)
    }
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
    if (scrollPending.current) {
      scrollPending.current = false
      el.scrollIntoView({ block: 'center' })
    }
  })

  const emitTrigger = useCallback(
    (text: string, at: number, el: HTMLTextAreaElement | null) => {
      const m = detectTrigger(text, at)
      const prev = openTrigger.current
      if (!m || dismissedAt.current === m.start) {
        if (!m) dismissedAt.current = null
        if (prev) {
          openTrigger.current = null
          props.onTriggerEnd?.(prev.kind)
        }
        return
      }
      openTrigger.current = m
      if (!props.onTrigger || !el) return
      const seg = splitSegments(text)[segmentIndexAt(splitSegments(text), at)]
      const rect = caretRect(el, at - (seg?.start ?? 0))
      const ev: TriggerEvent = {
        kind: m.kind,
        query: m.query,
        range: { start: m.start, end: m.end },
        get caret() {
          return caretRef.current
        },
        get text() {
          return valueRef.current
        },
        anchor: rect,
        dir: dirOf(seg?.text ?? ''),
        replace: (s) => replaceAt(m.start, m.end, s),
        replaceRange: (a, b, s, c) => replaceAt(a, b, s, c),
        dismiss: () => {
          dismissedAt.current = m.start
          openTrigger.current = null
          props.onTriggerEnd?.(m.kind)
        },
      }
      eventRef.current = ev
      props.onTrigger(ev)
    },
    [props.onTrigger, props.onTriggerEnd],
  )

  /**
   * Record one undo step, folding a burst of typing inside one segment into a single step, and
   * report it to a co-editing host when one is listening. Read-only pages and programmatic
   * changes never reach here (`readOnly` and `applying` stop them), so a remote edit and an undo
   * replay are never reported as a local step.
   */
  function record(next: string, at: number) {
    if (applying.current || readOnly) return
    const now = Date.now()
    const currentDoc = currentEntry(history.current).value
    const currentSegments = splitSegments(currentDoc)
    const entry: HistoryEntry = { value: next, caret: at }
    const afterSegments = splitSegments(next)
    const here = segmentIndexAt(currentSegments, Math.min(caret, currentDoc.length))
    const there = segmentIndexAt(afterSegments, at)
    const folds = now - historyAt.current < COALESCE_MS && here === there && stepId.current !== null
    // A folded burst reports the document as it stood before the burst began, not the keystroke
    // before this one, so the host always has the pair it needs to describe one local edit.
    const priorState = folds ? stepsBefore.current.get(stepId.current ?? '') : undefined
    const beforeDoc = priorState ? currentEntry(priorState).value : currentDoc
    const beforeSegments = priorState ? splitSegments(beforeDoc) : currentSegments
    if (folds) {
      history.current = replaceCurrent(history.current, entry)
    } else {
      const prior = history.current
      history.current = pushHistory(prior, entry)
      // The value did not change, so there is no step to name or report.
      if (history.current === prior) return
      stepSeq.current += 1
      stepId.current = `step-${stepSeq.current}`
      stepsBefore.current.set(stepId.current, prior)
      if (stepsBefore.current.size > HISTORY_LIMIT) {
        const oldest = stepsBefore.current.keys().next().value
        if (oldest !== undefined) stepsBefore.current.delete(oldest)
      }
    }
    historyAt.current = now
    const report = props.onLocalUndoStep
    if (!report || !stepId.current) return
    const step: LocalUndoStep = {
      id: stepId.current,
      blockId: blockIdOf(afterSegments[there]?.text ?? '', there),
      before: beforeSegments[here]?.text ?? '',
      after: afterSegments[there]?.text ?? '',
      at,
    }
    report(step)
  }

  /** Show a recorded step and put the caret back where it was. */
  function applyEntry(entry: HistoryEntry) {
    const at = Math.max(0, Math.min(entry.caret, entry.value.length))
    applying.current = true
    pendingCaret.current = at
    caretRef.current = at
    valueRef.current = entry.value
    openTrigger.current = null
    onChange(entry.value)
    setCaret(at)
    applying.current = false
  }

  // A document change that did not come from this editor (a reload, a restored draft) is its own step.
  useEffect(() => {
    if (applying.current) return
    if (value === currentEntry(history.current).value) return
    history.current = pushHistory(history.current, {
      value,
      caret: Math.min(caretRef.current, value.length),
    })
    historyAt.current = 0
  }, [value])

  function replaceAt(start: number, end: number, text: string, caretAt?: number) {
    const next = replaceRange(valueRef.current, start, end, text)
    const at = Math.max(0, Math.min(caretAt ?? start + text.length, next.length))
    pendingCaret.current = at
    caretRef.current = at
    valueRef.current = next
    record(next, at)
    onChange(next)
    setCaret(at)
    if (openTrigger.current) {
      props.onTriggerEnd?.(openTrigger.current.kind)
      openTrigger.current = null
    }
  }

  function commitSegment(nextText: string, selectionInSegment: number) {
    if (!active) return
    const next = replaceRange(value, active.start, active.end, nextText)
    const at = active.start + selectionInSegment
    record(next, at)
    onChange(next)
    setCaret(at)
    if (!composing.current) emitTrigger(next, at, areaRef.current)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!active || readOnly) return
    const el = e.currentTarget
    if (composing.current || e.nativeEvent.isComposing || e.keyCode === 229) return
    if ((e.metaKey || e.ctrlKey) && !e.altKey) {
      const key = e.key.toLowerCase()
      if (key === 'z' || key === 'y') {
        e.preventDefault()
        const step =
          key === 'y' || e.shiftKey ? redoHistory(history.current) : undoHistory(history.current)
        if (step) {
          history.current = step.state
          historyAt.current = 0
          applyEntry(step.entry)
        }
        return
      }
    }
    if (
      openTrigger.current &&
      eventRef.current &&
      FORWARDED_KEYS.has(e.key) &&
      props.onTriggerKey
    ) {
      if (props.onTriggerKey(openTrigger.current.kind, e.key, eventRef.current)) {
        e.preventDefault()
        return
      }
    }
    if (e.key === 'Escape' && openTrigger.current) {
      const k = openTrigger.current
      dismissedAt.current = k.start
      openTrigger.current = null
      props.onTriggerEnd?.(k.kind)
      return
    }
    const a = el.selectionStart
    const b = el.selectionEnd
    const mod = e.metaKey || e.ctrlKey
    if (mod && !e.shiftKey && !e.altKey && (e.key === 'b' || e.key === 'i')) {
      e.preventDefault()
      const r = toggleWrap(el.value, a, b, e.key === 'b' ? '**' : '*')
      pendingCaret.current = active.start + r.end
      commitSegment(r.text, r.end)
      return
    }
    if (e.key === 'Enter' && !e.shiftKey && !mod && a === b) {
      const lineStart = el.value.lastIndexOf('\n', a - 1) + 1
      const lineEnd = el.value.indexOf('\n', a)
      const atEnd = lineEnd === -1 || lineEnd === a
      const line = el.value.slice(lineStart, atEnd && lineEnd === -1 ? undefined : lineEnd)
      const act =
        atEnd && (active.kind === 'list' || active.kind === 'task') ? listEnter(line) : null
      if (act) {
        e.preventDefault()
        if (act.kind === 'exit') {
          const next = el.value.slice(0, lineStart) + el.value.slice(a)
          pendingCaret.current = active.start + lineStart
          commitSegment(next, lineStart)
        } else {
          const ins = `\n${act.prefix}`
          const next = el.value.slice(0, a) + ins + el.value.slice(a)
          pendingCaret.current = active.start + a + ins.length
          commitSegment(next, a + ins.length)
        }
        return
      }
    }
    if (e.key === 'Backspace' && a === 0 && b === 0 && active.index > 0) {
      e.preventDefault()
      const at = active.start - 1
      const merged = replaceRange(value, at, active.start, '')
      pendingCaret.current = at
      record(merged, at)
      onChange(merged)
      setCaret(at)
      return
    }
    if (
      e.key === 'ArrowUp' &&
      a === b &&
      !el.value.slice(0, a).includes('\n') &&
      active.index > 0
    ) {
      e.preventDefault()
      const at = active.start - 1
      pendingCaret.current = at
      setCaret(at)
      return
    }
    if (
      e.key === 'ArrowDown' &&
      a === b &&
      !el.value.slice(a).includes('\n') &&
      active.index < segments.length - 1
    ) {
      e.preventDefault()
      const at = active.end + 1
      pendingCaret.current = at
      setCaret(at)
    }
  }

  function syncSelection(el: HTMLTextAreaElement) {
    if (!active || composing.current) return
    const at = active.start + el.selectionStart
    if (at !== caret) setCaret(at)
    emitTrigger(value, at, el)
  }

  useEffect(
    () => () => {
      if (openTrigger.current) props.onTriggerEnd?.(openTrigger.current.kind)
    },
    [],
  )

  if (readOnly) {
    return (
      <div id={id} role="document" aria-label={label} className="mt-2 space-y-1">
        {segments.map((s) => (
          <SegmentView
            key={s.index}
            segment={s}
            dir={dirOf(s.text)}
            renderers={renderers ?? null}
            readOnly
            placeholder=""
            taskLabel={t('editor.core.task.toggle')}
            toggleOrdinal={toggleOrdinals.get(s.index)}
            activate={() => {}}
            setText={() => {}}
          />
        ))}
      </div>
    )
  }

  return (
    <div
      id={id}
      role="group"
      aria-label={label}
      className="mt-2 space-y-1 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700"
    >
      {segments.map((s) => {
        const dir = dirOf(s.text)
        if (s.index === activeIndex) {
          return (
            <textarea
              key={`a-${s.index}`}
              ref={(el) => {
                areaRef.current = el
              }}
              aria-label={label}
              aria-activedescendant={props.activeDescendant ?? undefined}
              dir={dir}
              rows={1}
              spellCheck
              placeholder={value === '' ? t('editor.core.placeholder') : undefined}
              className="block w-full resize-none overflow-hidden bg-transparent font-mono text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
              value={s.text}
              onChange={(e) => commitSegment(e.target.value, e.target.selectionStart)}
              onKeyDown={onKeyDown}
              onKeyUp={(e) => {
                if (!FORWARDED_KEYS.has(e.key)) syncSelection(e.currentTarget)
              }}
              onClick={(e) => syncSelection(e.currentTarget)}
              onSelect={(e) => {
                if (!composing.current) {
                  const el = e.currentTarget
                  const at = s.start + el.selectionStart
                  if (at !== caret) setCaret(at)
                }
              }}
              onCompositionStart={() => {
                composing.current = true
              }}
              onCompositionEnd={(e) => {
                composing.current = false
                const el = e.currentTarget
                emitTrigger(valueRef.current, s.start + el.selectionStart, el)
              }}
            />
          )
        }
        return (
          <div
            key={s.index}
            dir={dir}
            role="button"
            tabIndex={-1}
            aria-label={t('editor.core.block.edit')}
            className="cursor-text"
            onMouseDown={(e) => {
              e.preventDefault()
              pendingCaret.current = s.end
              setCaret(s.end)
            }}
          >
            <SegmentView
              segment={s}
              dir={dir}
              renderers={renderers ?? null}
              readOnly={false}
              placeholder=""
              taskLabel={t('editor.core.task.toggle')}
              toggleOrdinal={toggleOrdinals.get(s.index)}
              activate={(at) => {
                // A nested block passes the offset of its own line, so the caret lands there; a
                // block with no offset takes the end of the segment, as it always did.
                const target =
                  typeof at === 'number'
                    ? Math.max(s.start, Math.min(s.end, s.start + at))
                    : s.end
                pendingCaret.current = target
                setCaret(target)
              }}
              setText={(text) => onChange(replaceRange(value, s.start, s.end, text))}
            />
          </div>
        )
      })}
    </div>
  )
}

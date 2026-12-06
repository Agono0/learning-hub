'use client'

import { useEffect, useRef, useState } from 'react'
import { writeFailureText } from '@/lib/write-failure'
import {
  captureNoteSave,
  newNoteSession,
  noteEditorReducer,
  noteIsDirty,
  type NoteDestination,
  type NoteEdit,
  type NoteEditorEvent,
  type SaveSnapshot,
} from './note-editor-session'

interface Options {
  save: (snapshot: SaveSnapshot) => Promise<void>
  navigate: (destination: NoteDestination) => void
}
export function useNoteEditorSession({ save, navigate }: Options) {
  const [state, setState] = useState(newNoteSession)
  const current = useRef(state)
  const requests = useRef(0)
  const mounted = useRef(true)
  const dispatch = (event: NoteEditorEvent) => {
    current.current = noteEditorReducer(current.current, event)
    if (mounted.current) setState(current.current)
  }
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const dirty = noteIsDirty(state)
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const requestNavigation = (destination: NoteDestination) => {
    if (destination.kind === 'note' && destination.id === current.current.noteId) return
    if (noteIsDirty(current.current) || current.current.saving)
      dispatch({ type: 'request', destination })
    else navigate(destination)
  }
  const saveNow = async (continueAfter = false) => {
    const snapshot = captureNoteSave(current.current, ++requests.current)
    if (!snapshot) return
    dispatch({ type: 'save', snapshot })
    try {
      await save(snapshot)
      if (!mounted.current) return
      dispatch({ type: 'saved', snapshot })
      const next = current.current
      if (continueAfter && next.epoch === snapshot.epoch && !noteIsDirty(next) && next.pending) {
        const destination = next.pending
        dispatch({ type: 'cancel' })
        navigate(destination)
      }
    } catch (error) {
      dispatch({
        type: 'failed',
        snapshot,
        error: writeFailureText(error, 'failure.what.note'),
      })
    }
  }
  const discardAndContinue = () => {
    const destination = current.current.pending
    if (!destination) return
    dispatch({ type: 'cancel' })
    navigate(destination)
  }
  return {
    state,
    dirty,
    dispatch,
    requestNavigation,
    saveNow,
    discardAndContinue,
    edit: (patch: Partial<NoteEdit>) => dispatch({ type: 'edit', patch }),
    clearIfSelected: (id: number) => {
      if (current.current.noteId === id) dispatch({ type: 'select', id: null })
    },
    select: (id: number | null) => dispatch({ type: 'select', id }),
  }
}

'use client'

/**
 * A disclosure that mounts its children the first time it is opened, and not before.
 *
 * The course page mounted every panel at once, and each panel fetches in its own effect, so a
 * panel nobody opened still cost its request on every visit. A closed disclosure renders only the
 * label; opening it mounts the panel, which then loads. Once opened it stays mounted, so closing
 * and reopening does not refetch or lose what the person typed.
 *
 * This is about cost, not about who may see what: the label shows to every viewer. The label is
 * the panel's title, so the panel hides its own heading inside (`useInDisclosure`).
 */
import React, { createContext, useContext, useId, useState } from 'react'

const InDisclosure = createContext(false)

/**
 * True inside a MountOnOpen. The disclosure's button already carries the panel's title, so a panel
 * drops its own heading there instead of printing the same words twice.
 */
export function useInDisclosure(): boolean {
  return useContext(InDisclosure)
}

export function MountOnOpen({
  label,
  children,
  testId,
}: {
  label: string
  children: React.ReactNode
  testId?: string
}) {
  const bodyId = useId()
  const [open, setOpen] = useState(false)
  const [everOpened, setEverOpened] = useState(false)
  return (
    <section data-testid={testId}>
      <button
        type="button"
        className="btn-ghost w-full justify-between text-start [@media(pointer:coarse)]:min-h-11"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => {
          setOpen((v) => !v)
          setEverOpened(true)
        }}
      >
        {label}
      </button>
      <div id={bodyId} hidden={!open}>
        {everOpened ? <InDisclosure.Provider value>{children}</InDisclosure.Provider> : null}
      </div>
    </section>
  )
}

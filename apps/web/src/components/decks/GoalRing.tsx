'use client'

/**
 * A deck's daily goal as a ring on the deck row (spec 10.110 DGT-001, DGT-002).
 *
 * The ring is the same progress the count says, drawn once: the arc fills to the fraction of today's
 * goal that is done and stops at full, so a deck past its goal never looks like it needs more. The
 * count stays beside it as text, because colour and shape alone are not a reading, and the ring takes
 * its stroke from the current colour so light and dark both come from the token, not from a literal.
 */
import React from 'react'

export function GoalRing({ done, goal, label }: { done: number; goal: number; label: string }) {
  const fraction = goal > 0 ? Math.max(0, Math.min(1, done / goal)) : 0
  const radius = 7
  const circumference = 2 * Math.PI * radius
  return (
    <svg
      viewBox="0 0 18 18"
      className="me-1 inline-block h-3.5 w-3.5 align-[-2px]"
      role="img"
      aria-label={label}
    >
      <circle
        cx="9"
        cy="9"
        r={radius}
        fill="none"
        strokeWidth="2.5"
        className="stroke-current opacity-25"
      />
      <circle
        cx="9"
        cy="9"
        r={radius}
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={`${(circumference * fraction).toFixed(2)} ${circumference.toFixed(2)}`}
        transform="rotate(-90 9 9)"
        className="stroke-current"
      />
    </svg>
  )
}

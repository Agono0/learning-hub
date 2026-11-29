'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { menuStep, menuTypeahead } from '../lib/menu-navigation'
import { cx } from './cx'
export interface MenuItem {
  label: string
  icon?: React.ReactNode
  onSelect: () => void
  danger?: boolean
  disabled?: boolean
}
export interface MenuProps {
  label: string
  items: MenuItem[]
  children: React.ReactNode
  className?: string
  variant?: 'ghost' | 'secondary'
  disabled?: boolean
}
/** One menu tab stop; arrows/Home/End/type-ahead stay inside, Tab leaves without stealing focus. */
export function Menu({
  label,
  items,
  children,
  className,
  variant = 'ghost',
  disabled,
}: MenuProps) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(-1)
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const search = useRef({ value: '', at: 0 })
  const id = useId()
  const focus = (next: number) => {
    setIndex(next)
    refs.current[next]?.focus()
  }
  const close = (restore: boolean) => {
    setOpen(false)
    if (restore) trigger.current?.focus()
  }
  const show = (last = false) => {
    setIndex(menuStep(items, -1, last ? 'End' : 'Home'))
    search.current = { value: '', at: 0 }
    setOpen(true)
  }
  useEffect(() => {
    if (!open) return
    const first = items[index] && !items[index]!.disabled ? index : menuStep(items, -1, 'Home')
    setIndex(first)
    if (first >= 0) refs.current[first]?.focus()
    const pointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrap.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', pointer)
    return () => document.removeEventListener('pointerdown', pointer)
    // Item updates repair disabled focus; normal navigation owns its own focus below.
  }, [open, items])
  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])
  return (
    <div
      ref={wrap}
      className={cx('relative', className)}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          setOpen(false)
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        aria-label={label}
        disabled={disabled}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            show(event.key === 'ArrowUp')
          }
        }}
        className={cx(
          'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-strong) [@media(pointer:coarse)]:min-h-11',
          variant === 'ghost'
            ? 'text-neutral-700 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-(--hub-panel-2)'
            : 'border border-neutral-200 bg-neutral-100 text-neutral-800 dark:border-(--hub-border) dark:bg-(--hub-panel-2) dark:text-neutral-200',
        )}
      >
        {children}
        <ChevronDown
          className={cx('h-3.5 w-3.5 opacity-60 transition-transform', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          aria-label={label}
          className="absolute end-0 z-50 mt-1.5 w-56 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-neutral-200 bg-white p-1 shadow-xl dark:border-(--hub-border) dark:bg-(--hub-panel)"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              close(true)
              return
            }
            if (event.key === 'Tab') {
              setOpen(false)
              return
            }
            if (['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
              event.preventDefault()
              focus(menuStep(items, index, event.key))
              return
            }
            if (
              event.key.length === 1 &&
              event.key !== ' ' &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.altKey &&
              !event.nativeEvent.isComposing
            ) {
              const now = Date.now()
              const old = now - search.current.at <= 500 ? search.current.value : ''
              const text = old === event.key ? event.key : old + event.key
              search.current = { value: text, at: now }
              event.preventDefault()
              focus(menuTypeahead(items, index, text))
            }
          }}
        >
          {items.map((item, i) => (
            <button
              key={`${item.label}:${i}`}
              ref={(element) => {
                refs.current[i] = element
              }}
              role="menuitem"
              type="button"
              tabIndex={i === index && !item.disabled ? 0 : -1}
              disabled={item.disabled}
              onFocus={() => setIndex(i)}
              onClick={() => {
                close(true)
                item.onSelect()
              }}
              className={cx(
                'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-sm transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-strong) disabled:opacity-50 [@media(pointer:coarse)]:min-h-11',
                item.danger
                  ? 'text-danger-text hover:bg-danger-soft'
                  : 'text-neutral-700 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-(--hub-panel-2)',
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

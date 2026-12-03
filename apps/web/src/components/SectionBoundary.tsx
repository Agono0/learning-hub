'use client'

/**
 * One bad payload costs one card, not the page.
 *
 * Each billing section already guards a rejected promise and renders its own error card, but a
 * section that receives a 200 whose body is not the shape it expects throws while rendering, and
 * nothing between it and the page catches that: the whole /settings/billing came up blank, with no
 * heading, and the reader could not tell whether the page was broken or their workspace was empty.
 *
 * This boundary sits at the section seam and renders a plain card naming the section that failed.
 * It is a class component because React only routes render errors to componentDidCatch.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  /** What failed, in the reader's words: "the plan section". */
  name: string
  children: ReactNode
}

interface State {
  failed: boolean
}

export class SectionBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // The console keeps the stack; the card keeps the page standing.
    console.error(`[billing] ${this.props.name} failed to render`, error, info.componentStack)
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <section className="card space-y-2 p-4" role="alert">
          <h2 className="text-lg font-semibold text-strong">{this.props.name}</h2>
          <p className="text-sm text-secondary">
            This part of the page could not be shown. The rest of your billing is below.
          </p>
        </section>
      )
    }
    return this.props.children
  }
}

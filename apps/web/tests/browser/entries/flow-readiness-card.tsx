/**
 * The flow readiness card as /focus mounts it, for scripts/browser-render.mjs.
 *
 * The route itself needs a database and an owner session. This renders the card the page renders
 * (`<FlowStatePanel elapsedMinutes={0} />` - no block running, nothing graded) inside the app's own
 * providers and stylesheet, in the phone column the page gives it, and answers its one GET with the
 * evaluation the endpoint really builds for the values the card states:
 * `evaluateFlowState({ accuracy, elapsedFocusMinutes })`, the same call the handler makes.
 *
 * The stub refuses a request that does not state an accuracy, the way the handler does, so a card
 * that asked the server before a person stated anything fails here instead of looking fine.
 */
import React from 'react'
import { evaluateFlowState } from '@learning-hub/core/flow'
import { FlowStatePanel } from '../../../src/components/FlowStatePanel'
import { frameJson, frameLocale, frameMount, frameRequests, frameUrl } from './frame-mount'

const locale = frameLocale()
const requests = frameRequests()

window.fetch = (async (input: RequestInfo | URL) => {
  const url = frameUrl(input)
  requests.push(url)
  if (url.includes('/api/cognitive/flow-state')) {
    const params = new URL(url, window.location.href).searchParams
    const stated = params.get('accuracy')
    if (stated === null) return frameJson({ error: 'accuracy is required' }, 400)
    const flow = evaluateFlowState({
      accuracy: Number(stated),
      elapsedFocusMinutes: Number(params.get('elapsedMinutes') ?? 0),
    })
    return frameJson({ ok: true, flow })
  }
  return frameJson({ ok: true })
}) as typeof window.fetch

frameMount(
  <div className="mx-auto w-full max-w-md p-4">
    <FlowStatePanel elapsedMinutes={0} />
  </div>,
)

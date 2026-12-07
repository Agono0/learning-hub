/**
 * Browser client for the inbound webhook routes (spec 14.6 WHK-007). One small wrapper so the
 * developer settings panel shares the transport rules (no raw fetch) and the same error shape.
 */
import { apiGet, apiSend } from './transport'

/** One inbound endpoint as the list returns it: no token, no secret, only the public facts. */
export interface InboundEndpointView {
  id: string
  workspaceId: string
  label: string
  scheme: 'path' | 'signature'
  enabled: boolean
  lastCalledAt: number | null
  lastStatus: string | null
  createdAt: number
}

export interface InboundCreated {
  endpoint: InboundEndpointView
  pathToken: string
  secret: string | null
}

const base = '/api/webhooks/inbound'

export const inboundWebhooksApi = {
  list: (workspaceId: string) =>
    apiGet<{ endpoints: InboundEndpointView[] }>(
      `${base}?workspaceId=${encodeURIComponent(workspaceId)}`,
    ).then((r) => r.endpoints),

  create: (input: { workspaceId: string; label: string; scheme: 'path' | 'signature' }) =>
    apiSend<InboundCreated>(base, 'POST', input),

  setEnabled: (id: string, workspaceId: string, enabled: boolean) =>
    apiSend<{ endpoint: InboundEndpointView }>(`${base}/${encodeURIComponent(id)}`, 'PATCH', {
      workspaceId,
      enabled,
    }).then((r) => r.endpoint),

  rotate: (id: string, workspaceId: string) =>
    apiSend<InboundCreated & { senderMustUpdate: boolean }>(
      `${base}/${encodeURIComponent(id)}/rotate`,
      'POST',
      { workspaceId },
    ),

  remove: (id: string, workspaceId: string) =>
    apiSend<{ ok: true }>(`${base}/${encodeURIComponent(id)}`, 'DELETE', { workspaceId }),

  test: (id: string, workspaceId: string) =>
    apiSend<{
      ok: boolean
      eventId: string
      /** Endpoints the test event reached, and those it did not. */
      delivered: number
      failed: number
      /** Endpoints that auto-disabled on this event (WHK-004 rule 9). */
      disabled: string[]
    }>(`${base}/${encodeURIComponent(id)}/test`, 'POST', {
      workspaceId,
    }),
}

/**
 * Client for the outbound webhook management routes (WMG-001 to WMG-003). The panel keeps
 * no secrets: a created or rotated secret is returned once and held only in component state.
 */
import { apiGet, apiSend } from '@/lib/transport'

export type ManageHealth = 'healthy' | 'failing' | 'dead-lettered'

export interface ManagedEndpoint {
  id: string
  workspaceId: string
  url: string
  events: string[]
  enabled: boolean
  failureCount: number
  failingSince: number | null
  disabledAt: number | null
  disabledReason: string | null
  lastDeliveryAt: number | null
  lastFailureReason: string | null
  rotating: boolean
  secretPrevExpiresAt: number | null
  health: ManageHealth
}

export interface DeliveryRow {
  id: string
  eventId: string
  deliveryKey: string
  attempt: number
  status: string
  responseStatus: number | null
  isTest: boolean
  body: string | null
  createdAt: number
}

export const listEndpoints = (workspaceId: string) =>
  apiGet<{ endpoints: ManagedEndpoint[] }>('/api/webhooks', { workspaceId }).then(
    (r) => r.endpoints,
  )

export const createEndpoint = (workspaceId: string, url: string, events: string[]) =>
  apiSend<{ endpoint: ManagedEndpoint; secret: string }>('/api/webhooks', 'POST', {
    workspaceId,
    url,
    events,
  })

export const rotateEndpoint = (workspaceId: string, id: string) =>
  apiSend<{ endpoint: ManagedEndpoint; secret: string }>(`/api/webhooks/${id}/rotate`, 'POST', {
    workspaceId,
  })

export const setEndpointEnabled = (workspaceId: string, id: string, enabled: boolean) =>
  apiSend<{ endpoint: ManagedEndpoint }>(
    `/api/webhooks/${id}/${enabled ? 'enable' : 'disable'}`,
    'POST',
    { workspaceId },
  ).then((r) => r.endpoint)

export const deleteEndpoint = (workspaceId: string, id: string) =>
  apiSend<{ deleted: true }>(
    `/api/webhooks/${id}?workspaceId=${encodeURIComponent(workspaceId)}`,
    'DELETE',
  )

export const listDeliveries = (workspaceId: string, id: string) =>
  apiGet<{ deliveries: DeliveryRow[] }>(`/api/webhooks/${id}/deliveries`, { workspaceId }).then(
    (r) => r.deliveries,
  )

export const replayDelivery = (workspaceId: string, id: string, deliveryId: string) =>
  apiSend<{ delivery: DeliveryRow }>(
    `/api/webhooks/${id}/deliveries/${deliveryId}/replay`,
    'POST',
    { workspaceId },
  ).then((r) => r.delivery)

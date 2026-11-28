/** One call shape for every share-channels action. */
import { apiSend } from '@/lib/transport'

export async function shareAction<T>(body: Record<string, unknown>): Promise<T> {
  return apiSend<T>('/api/share-channels', 'POST', body)
}

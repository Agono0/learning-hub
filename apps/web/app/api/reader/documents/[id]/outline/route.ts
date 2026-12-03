// Route shim — the implementation lives in the runtime-neutral handler.
export { GET, PUT } from '@/server/handlers/reader/documents/[id]/outline/route'

export const runtime = 'nodejs'

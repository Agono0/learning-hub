// Route shim — the implementation lives in the runtime-neutral handler.
export { GET, PUT } from '@/server/handlers/reader/documents/[documentId]/position/route'

export const runtime = 'nodejs'

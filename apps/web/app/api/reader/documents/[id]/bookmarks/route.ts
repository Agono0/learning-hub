// Route shim — the implementation lives in the runtime-neutral handler.
export { GET, POST, DELETE } from '@/server/handlers/reader/documents/[id]/bookmarks/route'

export const runtime = 'nodejs'

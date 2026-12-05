// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/bookmarks/[id]/route).
export { PATCH, DELETE, PUT } from '@/server/handlers/bookmarks/[id]/route'

export const runtime = 'nodejs'

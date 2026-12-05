import { WorkspacePrincipalsStudio } from '@/components/WorkspacePrincipalsStudio'

/**
 * Members (spec 11 PRM-104, PRM-106, PRM-107, PRM-108). The screen lives at
 * its own route like the roles and audit studios, so a link can point at it.
 */
export default function WorkspaceMembersPage() {
  return <WorkspacePrincipalsStudio />
}

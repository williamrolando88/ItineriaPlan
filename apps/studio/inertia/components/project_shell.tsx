import { type ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { usePage } from '@inertiajs/react'
import { FileText, Layers, Users } from 'lucide-react'
import Page from '~/components/page'
import NavLink from '~/components/nav_link'
import { type ProjectHeaderDto } from '~/pages/projects/preview'

export default function ProjectShell({
  project,
  activeProposalId,
  children,
}: {
  project: ProjectHeaderDto
  activeProposalId?: string | null
  children: ReactNode
}) {
  const previewProposalId = activeProposalId ?? project.activeProposalId
  const path = usePage().url.split('?')[0]
  const isProposalsSection =
    path === `/projects/${project.id}` || path.startsWith(`/projects/${project.id}/proposals/`)

  return (
    <Page
      title={project.name}
      description={`${project.startDate} al ${project.endDate} · ${project.occupancy.adults} adultos, ${project.occupancy.children} niños, ${project.occupancy.infants} bebés`}
      actions={
        <div className="row-wrap">
          <Link route="projects.index" className="btn btn--secondary btn--sm">
            Volver
          </Link>
          {previewProposalId && (
            <Link
              route="proposals.preview"
              routeParams={{ projectId: project.id, id: previewProposalId }}
              className="btn btn--primary btn--sm"
            >
              <FileText size={14} /> Vista HTML / PDF
            </Link>
          )}
        </div>
      }
    >
      <div className="sidebar-layout">
        <nav className="sidebar-layout__nav" aria-label="Proyecto">
          <NavLink
            route="travelers.index"
            routeParams={{ projectId: project.id }}
            className="sidebar-layout__item"
          >
            <Users size={15} />
            Viajeros ({project.occupancy.total})
          </NavLink>
          <NavLink
            route="projects.show"
            routeParams={{ id: project.id }}
            active={isProposalsSection}
            className="sidebar-layout__item"
          >
            <Layers size={15} />
            Propuestas
          </NavLink>
        </nav>

        <div className="sidebar-layout__content stack-md">{children}</div>
      </div>
    </Page>
  )
}

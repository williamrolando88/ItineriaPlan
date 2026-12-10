import { type ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { usePage } from '@inertiajs/react'
import { ArrowLeft, Layers, Users } from 'lucide-react'
import Page from '~/components/page'
import NavLink from '~/components/nav_link'
import { Button } from '~/components/ui/button'
import { type ProjectHeaderDto } from '~/pages/projects/preview'

const sidebarItemClass =
  'inline-flex h-9 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground aria-[current=page]:bg-brand/12 aria-[current=page]:text-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25'

export default function ProjectShell({
  project,
  children,
}: {
  project: ProjectHeaderDto
  children: ReactNode
}) {
  const path = usePage().url.split('?')[0]
  const isProposalsSection =
    path === `/projects/${project.id}` || path.startsWith(`/projects/${project.id}/proposals/`)

  return (
    <Page
      title={project.name}
      description={`${project.startDate} al ${project.endDate} · ${project.occupancy.adults} adultos, ${project.occupancy.children} niños, ${project.occupancy.infants} bebés`}
      actions={
        <Button asChild variant="secondary" size="sm">
          <Link route="projects.index">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Volver
          </Link>
        </Button>
      }
    >
      <div className="grid items-start gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
        <nav
          className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-card p-2 md:flex-col"
          aria-label="Proyecto"
        >
          <NavLink
            route="travelers.index"
            routeParams={{ projectId: project.id }}
            className={sidebarItemClass}
          >
            <Users className="size-4" aria-hidden="true" />
            Viajeros ({project.occupancy.total})
          </NavLink>
          <NavLink
            route="projects.show"
            routeParams={{ id: project.id }}
            active={isProposalsSection}
            className={sidebarItemClass}
          >
            <Layers className="size-4" aria-hidden="true" />
            Propuestas
          </NavLink>
        </nav>

        <div className="flex min-w-0 flex-col gap-5">{children}</div>
      </div>
    </Page>
  )
}

import { useState } from 'react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import ActionMenu from '~/components/action_menu'
import Modal from '~/components/modal'
import DeleteProjectModal from '~/components/delete_project_modal'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { Archive, ArchiveRestore, Calendar, Check, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { DropdownMenuItem } from '~/components/ui/dropdown_menu'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'

type ProjectListItem = {
  id: string
  name: string
  status: string
  startDate: string
  endDate: string
  activeProposalId: string | null
  occupancy: { adults: number; children: number; infants: number; total: number }
  proposalsCount: number
  createdAt: string
}

function ProjectFields({
  defaults,
  errors,
}: {
  defaults?: Partial<ProjectListItem>
  errors: Record<string, string | undefined>
}) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor="project-name">Nombre *</Label>
        <Input
          id="project-name"
          name="name"
          defaultValue={defaults?.name ?? ''}
          placeholder="Europa 2027"
          aria-invalid={errors.name ? 'true' : 'false'}
          required
        />
        {errors.name && <span className="text-[12.5px] text-destructive">{errors.name}</span>}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="project-start">Fecha inicio *</Label>
        <Input
          id="project-start"
          name="startDate"
          type="date"
          defaultValue={defaults?.startDate ?? ''}
          aria-invalid={errors.startDate ? 'true' : 'false'}
          required
        />
        {errors.startDate && (
          <span className="text-[12.5px] text-destructive">{errors.startDate}</span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="project-end">Fecha fin *</Label>
        <Input
          id="project-end"
          name="endDate"
          type="date"
          defaultValue={defaults?.endDate ?? ''}
          aria-invalid={errors.endDate ? 'true' : 'false'}
          required
        />
        {errors.endDate && <span className="text-[12.5px] text-destructive">{errors.endDate}</span>}
      </div>
    </div>
  )
}

export default function ProjectsIndex({
  projects,
  showArchived,
  archivedCount,
}: InertiaProps<{ projects: ProjectListItem[]; showArchived: boolean; archivedCount: number }>) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectListItem | null>(null)
  const [deletingProject, setDeletingProject] = useState<ProjectListItem | null>(null)

  return (
    <Page
      title="Proyectos"
      description="Proyectos de viaje y propuestas de alojamiento."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href={showArchived ? '/projects' : '/projects?archived=1'}>
              <Archive className="size-3.5" aria-hidden="true" />
              {showArchived ? 'Ocultar archivados' : `Ver archivados (${archivedCount})`}
            </Link>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingProject(null)
              setIsCreateOpen(true)
            }}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Nuevo proyecto
          </Button>
        </div>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Listado ({projects.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {projects.length === 0 ? (
            <p className="text-pretty text-[13px] text-muted-foreground">
              {showArchived ? 'Todavía no hay proyectos creados.' : 'No hay proyectos activos.'}
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {projects.map((project) => {
                const isArchived = project.status === 'archived'
                return (
                  <div
                    key={project.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-background/50 transition-colors hover:border-brand/50 hover:bg-card"
                  >
                    <Link
                      route="projects.show"
                      routeParams={{ id: project.id }}
                      className="flex min-w-0 flex-1 flex-col gap-1.5 p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-semibold text-foreground">
                          {project.name}
                        </strong>
                        {isArchived && <Badge>Archivado</Badge>}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-brand" aria-hidden="true" />
                          {project.startDate} al {project.endDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="size-3.5 text-brand" aria-hidden="true" />
                          {project.occupancy.total} viajeros ({project.occupancy.adults}A /{' '}
                          {project.occupancy.children}N / {project.occupancy.infants}B)
                        </span>
                        <span className="font-mono">{project.proposalsCount} propuestas</span>
                      </div>
                    </Link>

                    <ActionMenu label={`Opciones de ${project.name}`} className="pr-3 shrink-0">
                      {(close) => (
                        <>
                          <DropdownMenuItem
                            onSelect={() => {
                              setIsCreateOpen(false)
                              setEditingProject(project)
                            }}
                          >
                            <Pencil aria-hidden="true" /> Editar
                          </DropdownMenuItem>

                          <Form
                            route="projects.toggle_archive"
                            routeParams={{ id: project.id }}
                            onSuccess={close}
                          >
                            <DropdownMenuItem asChild onSelect={(e) => e.preventDefault()}>
                              <button type="submit" className="w-full text-left">
                                {isArchived ? (
                                  <ArchiveRestore aria-hidden="true" />
                                ) : (
                                  <Archive aria-hidden="true" />
                                )}
                                {isArchived ? 'Reactivar' : 'Archivar'}
                              </button>
                            </DropdownMenuItem>
                          </Form>

                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onSelect={() => setDeletingProject(project)}
                          >
                            <Trash2 aria-hidden="true" /> Borrar
                          </DropdownMenuItem>
                        </>
                      )}
                    </ActionMenu>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal open={isCreateOpen} title="Nuevo proyecto" onClose={() => setIsCreateOpen(false)}>
        <Form route="projects.store" resetOnSuccess onSuccess={() => setIsCreateOpen(false)}>
          {({ errors, processing }) => (
            <div className="flex flex-col gap-5">
              <ProjectFields errors={errors} />
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={processing}>
                  <Plus className="size-3.5" aria-hidden="true" />
                  {processing ? 'Creando…' : 'Crear proyecto'}
                </Button>
              </div>
            </div>
          )}
        </Form>
      </Modal>

      <Modal
        open={editingProject !== null}
        title="Editar proyecto"
        onClose={() => setEditingProject(null)}
      >
        {editingProject && (
          <Form
            key={editingProject.id}
            route="projects.update"
            routeParams={{ id: editingProject.id }}
            onSuccess={() => setEditingProject(null)}
          >
            {({ errors, processing }) => (
              <div className="flex flex-col gap-5">
                <ProjectFields defaults={editingProject} errors={errors} />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingProject(null)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" size="sm" disabled={processing}>
                    <Check className="size-3.5" aria-hidden="true" />
                    {processing ? 'Guardando…' : 'Guardar cambios'}
                  </Button>
                </div>
              </div>
            )}
          </Form>
        )}
      </Modal>

      <DeleteProjectModal project={deletingProject} onClose={() => setDeletingProject(null)} />
    </Page>
  )
}

ProjectsIndex.layout = [AppLayout]

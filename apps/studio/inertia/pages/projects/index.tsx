import { useState } from 'react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import ActionMenu from '~/components/action_menu'
import Modal from '~/components/modal'
import DeleteProjectModal from '~/components/delete_project_modal'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { Archive, ArchiveRestore, Calendar, Check, Pencil, Plus, Trash2, Users } from 'lucide-react'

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
    <div className="grid-2">
      <div className="field" style={{ gridColumn: '1 / -1' }}>
        <label className="field__label">Nombre *</label>
        <input
          name="name"
          defaultValue={defaults?.name ?? ''}
          className="field__input"
          placeholder="Europa 2027"
          required
        />
        {errors.name && <span className="field__error">{errors.name}</span>}
      </div>
      <div className="field">
        <label className="field__label">Fecha inicio *</label>
        <input
          name="startDate"
          type="date"
          defaultValue={defaults?.startDate ?? ''}
          className="field__input"
          required
        />
        {errors.startDate && <span className="field__error">{errors.startDate}</span>}
      </div>
      <div className="field">
        <label className="field__label">Fecha fin *</label>
        <input
          name="endDate"
          type="date"
          defaultValue={defaults?.endDate ?? ''}
          className="field__input"
          required
        />
        {errors.endDate && <span className="field__error">{errors.endDate}</span>}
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
        <div className="row-wrap">
          <Link
            href={showArchived ? '/projects' : '/projects?archived=1'}
            className="btn btn--secondary btn--sm"
          >
            <Archive size={14} />
            {showArchived ? 'Ocultar archivados' : `Ver archivados (${archivedCount})`}
          </Link>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => {
              setEditingProject(null)
              setIsCreateOpen(true)
            }}
          >
            <Plus size={14} /> Nuevo proyecto
          </button>
        </div>
      }
    >
      <section className="panel">
        <div className="section__header">
          <h2 className="section__title">Listado ({projects.length})</h2>
        </div>
        <div className="section__body">
          {projects.length === 0 ? (
            <p className="field__hint">
              {showArchived ? 'Todavía no hay proyectos creados.' : 'No hay proyectos activos.'}
            </p>
          ) : (
            <div className="stack-sm">
              {projects.map((project) => {
                const isArchived = project.status === 'archived'
                return (
                  <div key={project.id} className="project-card">
                    <Link
                      route="projects.show"
                      routeParams={{ id: project.id }}
                      className="project-card__link stack-sm"
                      style={{ gap: 4 }}
                    >
                      <div className="row-wrap">
                        <strong>{project.name}</strong>
                        {isArchived && <span className="badge">Archivado</span>}
                      </div>
                      <div className="row-wrap field__hint">
                        <span className="row-wrap" style={{ gap: 4 }}>
                          <Calendar size={13} /> {project.startDate} al {project.endDate}
                        </span>
                        <span className="row-wrap" style={{ gap: 4 }}>
                          <Users size={13} /> {project.occupancy.total} viajeros (
                          {project.occupancy.adults}A / {project.occupancy.children}N /{' '}
                          {project.occupancy.infants}B)
                        </span>
                        <span>{project.proposalsCount} propuestas</span>
                      </div>
                    </Link>

                    <ActionMenu
                      label={`Opciones de ${project.name}`}
                      className="project-card__actions"
                    >
                      {(close) => (
                        <>
                          <button
                            type="button"
                            className="menu-item"
                            role="menuitem"
                            onClick={() => {
                              close()
                              setIsCreateOpen(false)
                              setEditingProject(project)
                            }}
                          >
                            <Pencil size={14} /> Editar
                          </button>

                          <Form
                            route="projects.toggle_archive"
                            routeParams={{ id: project.id }}
                            onSuccess={close}
                          >
                            <button type="submit" className="menu-item" role="menuitem">
                              {isArchived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                              {isArchived ? 'Reactivar' : 'Archivar'}
                            </button>
                          </Form>

                          <button
                            type="button"
                            className="menu-item menu-item--danger"
                            role="menuitem"
                            onClick={() => {
                              close()
                              setDeletingProject(project)
                            }}
                          >
                            <Trash2 size={14} /> Borrar
                          </button>
                        </>
                      )}
                    </ActionMenu>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <Modal open={isCreateOpen} title="Nuevo proyecto" onClose={() => setIsCreateOpen(false)}>
        <Form route="projects.store" resetOnSuccess onSuccess={() => setIsCreateOpen(false)}>
          {({ errors, processing }) => (
            <div className="stack-md">
              <ProjectFields errors={errors} />
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn--primary btn--sm" disabled={processing}>
                  <Plus size={14} /> {processing ? 'Creando…' : 'Crear proyecto'}
                </button>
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
              <div className="stack-md">
                <ProjectFields defaults={editingProject} errors={errors} />
                <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setEditingProject(null)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn--primary btn--sm" disabled={processing}>
                    <Check size={14} /> {processing ? 'Guardando…' : 'Guardar cambios'}
                  </button>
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

import { useState } from 'react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import Modal from '~/components/modal'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { Calendar, Check, Pencil, Plus, Users } from 'lucide-react'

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
  projectStatuses,
  errors,
}: {
  defaults?: Partial<ProjectListItem>
  projectStatuses?: string[]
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
      {projectStatuses && (
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label className="field__label">Estado *</label>
          <select name="status" defaultValue={defaults?.status ?? 'draft'} className="field__input">
            {projectStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {errors.status && <span className="field__error">{errors.status}</span>}
        </div>
      )}
    </div>
  )
}

export default function ProjectsIndex({
  projects,
  projectStatuses,
}: InertiaProps<{ projects: ProjectListItem[]; projectStatuses: string[] }>) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectListItem | null>(null)

  return (
    <Page
      title="Proyectos"
      description="Proyectos de viaje y propuestas de alojamiento."
      actions={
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
      }
    >
      <section className="panel">
        <div className="section__header">
          <h2 className="section__title">Listado ({projects.length})</h2>
        </div>
        <div className="section__body">
          {projects.length === 0 ? (
            <p className="field__hint">Todavía no hay proyectos creados.</p>
          ) : (
            <div className="stack-sm">
              {projects.map((project) => (
                <div key={project.id} className="card-item row-between">
                  <div className="stack-sm" style={{ gap: 4 }}>
                    <div className="row-wrap">
                      <Link
                        route="projects.show"
                        routeParams={{ id: project.id }}
                        className="il"
                        style={{ fontWeight: 600 }}
                      >
                        {project.name}
                      </Link>
                      <span className="badge">{project.status}</span>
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
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => {
                        setIsCreateOpen(false)
                        setEditingProject(project)
                      }}
                    >
                      <Pencil size={14} /> Editar
                    </button>
                    <Link
                      route="projects.show"
                      routeParams={{ id: project.id }}
                      className="btn btn--secondary btn--sm"
                    >
                      Abrir
                    </Link>
                  </div>
                </div>
              ))}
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
                <ProjectFields
                  defaults={editingProject}
                  projectStatuses={projectStatuses}
                  errors={errors}
                />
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
    </Page>
  )
}

ProjectsIndex.layout = [AppLayout]

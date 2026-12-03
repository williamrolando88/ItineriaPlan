import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { Calendar, Plus, Users } from 'lucide-react'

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

export default function ProjectsIndex({ projects }: InertiaProps<{ projects: ProjectListItem[] }>) {
  return (
    <Page title="Proyectos" description="Proyectos de viaje y propuestas de alojamiento.">
      <div className="stack-md">
        <section className="panel">
          <div className="section__header">
            <h2 className="section__title">Nuevo proyecto</h2>
            <p className="section__description">Define el viaje y sus fechas principales.</p>
          </div>
          <div className="section__body">
            <Form route="projects.store" resetOnSuccess>
              {({ errors, processing }) => (
                <div className="stack-sm">
                  <div className="grid-3">
                    <div className="field">
                      <label className="field__label" htmlFor="name">
                        Nombre
                      </label>
                      <input
                        id="name"
                        name="name"
                        className="field__input"
                        placeholder="Europa 2027"
                        required
                      />
                      {errors.name && <span className="field__error">{errors.name}</span>}
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="startDate">
                        Fecha inicio
                      </label>
                      <input
                        id="startDate"
                        name="startDate"
                        type="date"
                        className="field__input"
                        required
                      />
                      {errors.startDate && <span className="field__error">{errors.startDate}</span>}
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="endDate">
                        Fecha fin
                      </label>
                      <input
                        id="endDate"
                        name="endDate"
                        type="date"
                        className="field__input"
                        required
                      />
                      {errors.endDate && <span className="field__error">{errors.endDate}</span>}
                    </div>
                  </div>
                  <div>
                    <button type="submit" className="btn btn--primary" disabled={processing}>
                      <Plus size={15} /> {processing ? 'Creando…' : 'Crear proyecto'}
                    </button>
                  </div>
                </div>
              )}
            </Form>
          </div>
        </section>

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
                  <Link
                    key={project.id}
                    route="projects.show"
                    routeParams={{ id: project.id }}
                    className="card-item row-between"
                  >
                    <div className="stack-sm" style={{ gap: 4 }}>
                      <div className="row-wrap">
                        <strong>{project.name}</strong>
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
                    <span className="btn btn--secondary btn--sm">Abrir</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </Page>
  )
}

ProjectsIndex.layout = [AppLayout]

import { useState } from 'react'
import AppLayout from '~/layouts/app'
import ActionMenu from '~/components/action_menu'
import Modal from '~/components/modal'
import ProjectShell from '~/components/project_shell'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { type ProjectHeaderDto } from './preview'
import { Check, FolderOpen, Pencil, Plus, Trash2 } from 'lucide-react'

type ProposalSummaryDto = {
  id: string
  version: number
  roomsCount: number
  notes: string[]
  createdAt: string
  stagesCount: number
  isActive: boolean
}

function ProposalFields({
  defaults,
  errors,
}: {
  defaults?: Partial<ProposalSummaryDto>
  errors: Record<string, string | undefined>
}) {
  return (
    <div className="stack-sm">
      <div className="field">
        <label className="field__label">Número de habitaciones *</label>
        <input
          name="roomsCount"
          type="number"
          min={1}
          max={50}
          defaultValue={defaults?.roomsCount ?? 1}
          className="field__input"
          required
        />
        {errors.roomsCount && <span className="field__error">{errors.roomsCount}</span>}
      </div>
      <div className="field">
        <label className="field__label">Notas al pie (1 línea por viñeta)</label>
        <textarea
          name="notesText"
          defaultValue={defaults?.notes?.join('\n') ?? ''}
          className="field__input"
          placeholder="Ej. Check-in desde las 15:00"
        />
        {errors.notesText && <span className="field__error">{errors.notesText}</span>}
      </div>
    </div>
  )
}

export default function ProjectShow({
  project,
  proposals,
}: InertiaProps<{
  project: ProjectHeaderDto
  proposals: ProposalSummaryDto[]
}>) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingProposal, setEditingProposal] = useState<ProposalSummaryDto | null>(null)
  const [deletingProposal, setDeletingProposal] = useState<ProposalSummaryDto | null>(null)

  return (
    <ProjectShell project={project}>
      <section className="panel">
        <div className="section__header row-between">
          <div>
            <h2 className="section__title">Propuestas ({proposals.length})</h2>
            <p className="section__description">Histórico de propuestas del proyecto</p>
          </div>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => {
              setEditingProposal(null)
              setIsCreateOpen(true)
            }}
          >
            <Plus size={14} /> Nueva propuesta
          </button>
        </div>

        <div className="section__body">
          {proposals.length === 0 ? (
            <p className="field__hint">Todavía no hay propuestas creadas para este proyecto.</p>
          ) : (
            <div className="stack-sm">
              {proposals.map((p) => (
                <div key={p.id} className="project-card">
                  <Link
                    route="proposals.show"
                    routeParams={{ projectId: project.id, id: p.id }}
                    className="project-card__link stack-sm"
                    style={{ gap: 4 }}
                  >
                    <div className="row-wrap">
                      <FolderOpen size={15} />
                      <strong>Propuesta v{p.version}</strong>
                      {p.isActive && <span className="badge badge--ok">Activa</span>}
                    </div>
                    <div className="row-wrap field__hint">
                      <span>
                        {p.roomsCount} {p.roomsCount === 1 ? 'habitación' : 'habitaciones'}
                      </span>
                      <span>
                        {p.stagesCount} {p.stagesCount === 1 ? 'etapa' : 'etapas'}
                      </span>
                    </div>
                  </Link>

                  <ActionMenu
                    label={`Opciones de Propuesta v${p.version}`}
                    className="project-card__actions"
                  >
                    {(close) => (
                      <>
                        {!p.isActive && (
                          <Form
                            route="proposals.activate"
                            routeParams={{ projectId: project.id, id: p.id }}
                            onSuccess={close}
                          >
                            <button type="submit" className="menu-item" role="menuitem">
                              <Check size={14} /> Marcar como activa
                            </button>
                          </Form>
                        )}
                        <button
                          type="button"
                          className="menu-item"
                          role="menuitem"
                          onClick={() => {
                            close()
                            setIsCreateOpen(false)
                            setEditingProposal(p)
                          }}
                        >
                          <Pencil size={14} /> Editar
                        </button>
                        <button
                          type="button"
                          className="menu-item menu-item--danger"
                          role="menuitem"
                          onClick={() => {
                            close()
                            setDeletingProposal(p)
                          }}
                        >
                          <Trash2 size={14} /> Eliminar
                        </button>
                      </>
                    )}
                  </ActionMenu>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal open={isCreateOpen} title="Nueva propuesta" onClose={() => setIsCreateOpen(false)}>
        <Form
          route="proposals.store"
          routeParams={{ projectId: project.id }}
          resetOnSuccess
          onSuccess={() => setIsCreateOpen(false)}
        >
          {({ errors, processing }) => (
            <div className="stack-md">
              <ProposalFields errors={errors} />
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn--primary btn--sm" disabled={processing}>
                  <Plus size={14} /> {processing ? 'Creando…' : 'Crear propuesta'}
                </button>
              </div>
            </div>
          )}
        </Form>
      </Modal>

      <Modal
        open={editingProposal !== null}
        title={
          editingProposal ? `Editar propuesta v${editingProposal.version}` : 'Editar propuesta'
        }
        onClose={() => setEditingProposal(null)}
      >
        {editingProposal && (
          <Form
            key={editingProposal.id}
            route="proposals.update"
            routeParams={{ projectId: project.id, id: editingProposal.id }}
            onSuccess={() => setEditingProposal(null)}
          >
            {({ errors, processing }) => (
              <div className="stack-md">
                <ProposalFields defaults={editingProposal} errors={errors} />
                <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setEditingProposal(null)}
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

      <Modal
        open={deletingProposal !== null}
        title="Eliminar propuesta"
        onClose={() => setDeletingProposal(null)}
      >
        {deletingProposal && (
          <div className="stack-md">
            <p style={{ fontSize: 14, color: 'var(--ink-2)' }}>
              Esta acción eliminará permanentemente la{' '}
              <strong>Propuesta v{deletingProposal.version}</strong> y todas sus etapas y opciones
              de alojamiento. Esta acción no se puede deshacer.
            </p>
            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setDeletingProposal(null)}
              >
                Cancelar
              </button>
              <Form
                route="proposals.destroy"
                routeParams={{ projectId: project.id, id: deletingProposal.id }}
                onSuccess={() => setDeletingProposal(null)}
              >
                {({ processing }) => (
                  <button type="submit" className="btn btn--danger btn--sm" disabled={processing}>
                    <Trash2 size={14} /> {processing ? 'Eliminando…' : 'Eliminar propuesta'}
                  </button>
                )}
              </Form>
            </div>
          </div>
        )}
      </Modal>
    </ProjectShell>
  )
}

ProjectShow.layout = [AppLayout]

import { useState } from 'react'
import { Form } from '@adonisjs/inertia/react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import AppLayout from '~/layouts/app'
import ActionMenu from '~/components/action_menu'
import Modal from '~/components/modal'
import ProjectShell from '~/components/project_shell'
import { type InertiaProps } from '~/types'
import { type ProjectHeaderDto } from '~/pages/projects/preview'

type TravelerDto = {
  id: string
  firstName: string
  middleName: string | null
  paternalSurname: string
  maternalSurname: string | null
  birthDate: string
  documentType: string
  documentNumber: string
}

type DocumentTypeOption = {
  value: string
  label: string
}

function TravelerFields({
  defaults,
  documentTypes,
  errors,
}: {
  defaults?: Partial<TravelerDto>
  documentTypes: DocumentTypeOption[]
  errors: Record<string, string | undefined>
}) {
  return (
    <div className="grid-2">
      <div className="field">
        <label className="field__label">Primer nombre *</label>
        <input
          name="firstName"
          defaultValue={defaults?.firstName ?? ''}
          className="field__input"
          required
        />
        {errors.firstName && <span className="field__error">{errors.firstName}</span>}
      </div>
      <div className="field">
        <label className="field__label">Segundo nombre</label>
        <input
          name="middleName"
          defaultValue={defaults?.middleName ?? ''}
          className="field__input"
        />
      </div>
      <div className="field">
        <label className="field__label">Apellido paterno *</label>
        <input
          name="paternalSurname"
          defaultValue={defaults?.paternalSurname ?? ''}
          className="field__input"
          required
        />
        {errors.paternalSurname && <span className="field__error">{errors.paternalSurname}</span>}
      </div>
      <div className="field">
        <label className="field__label">Apellido materno</label>
        <input
          name="maternalSurname"
          defaultValue={defaults?.maternalSurname ?? ''}
          className="field__input"
        />
      </div>
      <div className="field" style={{ gridColumn: '1 / 2' }}>
        <label className="field__label">Fecha nacimiento *</label>
        <input
          name="birthDate"
          type="date"
          defaultValue={defaults?.birthDate ?? ''}
          className="field__input"
          required
        />
        {errors.birthDate && <span className="field__error">{errors.birthDate}</span>}
      </div>
      <div className="field" style={{ gridColumn: '1 / 2' }}>
        <label className="field__label">Tipo de documento *</label>
        <select
          name="documentType"
          className="field__input"
          defaultValue={defaults?.documentType ?? 'passport'}
        >
          {documentTypes.map((dt) => (
            <option key={dt.value} value={dt.value}>
              {dt.label}
            </option>
          ))}
        </select>
        {errors.documentType && <span className="field__error">{errors.documentType}</span>}
      </div>
      <div className="field">
        <label className="field__label">Número de documento *</label>
        <input
          name="documentNumber"
          defaultValue={defaults?.documentNumber ?? ''}
          className="field__input"
          required
        />
        {errors.documentNumber && <span className="field__error">{errors.documentNumber}</span>}
      </div>
    </div>
  )
}

export default function ProjectTravelers({
  project,
  travelers,
  documentTypes,
}: InertiaProps<{
  project: ProjectHeaderDto
  travelers: TravelerDto[]
  documentTypes: DocumentTypeOption[]
}>) {
  const [editingTraveler, setEditingTraveler] = useState<TravelerDto | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [deletingTraveler, setDeletingTraveler] = useState<TravelerDto | null>(null)

  const documentLabels = Object.fromEntries(documentTypes.map((dt) => [dt.value, dt.label]))

  return (
    <ProjectShell project={project}>
      <section className="panel">
        <div className="section__header row-between">
          <h2 className="section__title">Viajeros ({travelers.length})</h2>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => {
              setEditingTraveler(null)
              setIsCreateOpen(true)
            }}
          >
            <Plus size={14} /> Nuevo
          </button>
        </div>

        <div className="section__body">
          {travelers.length === 0 ? (
            <p className="field__hint">Todavía no hay viajeros registrados en este proyecto.</p>
          ) : (
            <div className="stack-sm">
              {travelers.map((t) => (
                <div key={t.id} className="card-item row-between">
                  <div>
                    <strong>
                      {[t.firstName, t.middleName, t.paternalSurname, t.maternalSurname]
                        .filter(Boolean)
                        .join(' ')}
                    </strong>
                    <div className="field__hint">
                      Nac: {t.birthDate} · {documentLabels[t.documentType] ?? t.documentType}:{' '}
                      {t.documentNumber}
                    </div>
                  </div>
                  <ActionMenu label={`Opciones de ${t.firstName} ${t.paternalSurname}`}>
                    {(close) => (
                      <>
                        <button
                          type="button"
                          className="menu-item"
                          role="menuitem"
                          onClick={() => {
                            close()
                            setIsCreateOpen(false)
                            setEditingTraveler(t)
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
                            setDeletingTraveler(t)
                          }}
                        >
                          <Trash2 size={14} /> Borrar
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

      <Modal open={isCreateOpen} title="Nuevo viajero" onClose={() => setIsCreateOpen(false)}>
        <Form
          route="travelers.store"
          routeParams={{ projectId: project.id }}
          resetOnSuccess
          onSuccess={() => setIsCreateOpen(false)}
        >
          {({ errors, processing }) => (
            <div className="stack-md">
              <TravelerFields documentTypes={documentTypes} errors={errors} />
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn--primary btn--sm" disabled={processing}>
                  <Plus size={14} /> {processing ? 'Agregando…' : 'Agregar viajero'}
                </button>
              </div>
            </div>
          )}
        </Form>
      </Modal>

      <Modal
        open={editingTraveler !== null}
        title="Editar viajero"
        onClose={() => setEditingTraveler(null)}
      >
        {editingTraveler && (
          <Form
            key={editingTraveler.id}
            route="travelers.update"
            routeParams={{ projectId: project.id, id: editingTraveler.id }}
            onSuccess={() => setEditingTraveler(null)}
          >
            {({ errors, processing }) => (
              <div className="stack-md">
                <TravelerFields
                  defaults={editingTraveler}
                  documentTypes={documentTypes}
                  errors={errors}
                />
                <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setEditingTraveler(null)}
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
        open={deletingTraveler !== null}
        title="Borrar viajero"
        onClose={() => setDeletingTraveler(null)}
      >
        {deletingTraveler && (
          <div className="stack-md">
            <p style={{ fontSize: 14, color: 'var(--ink-2)' }}>
              Esta acción eliminará permanentemente al viajero{' '}
              <strong>
                {[
                  deletingTraveler.firstName,
                  deletingTraveler.middleName,
                  deletingTraveler.paternalSurname,
                  deletingTraveler.maternalSurname,
                ]
                  .filter(Boolean)
                  .join(' ')}
              </strong>{' '}
              de este proyecto. Esta acción no se puede deshacer.
            </p>
            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setDeletingTraveler(null)}
              >
                Cancelar
              </button>
              <Form
                route="travelers.destroy"
                routeParams={{ projectId: project.id, id: deletingTraveler.id }}
                onSuccess={() => setDeletingTraveler(null)}
              >
                {({ processing }) => (
                  <button type="submit" className="btn btn--danger btn--sm" disabled={processing}>
                    <Trash2 size={14} /> {processing ? 'Borrando…' : 'Borrar viajero'}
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

ProjectTravelers.layout = [AppLayout]

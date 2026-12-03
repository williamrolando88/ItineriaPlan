import { useEffect, useState } from 'react'
import { Form } from '@adonisjs/inertia/react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import AppLayout from '~/layouts/app'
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
    <div className="grid-3">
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
      <div className="field">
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
      <div className="field">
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
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  useEffect(() => {
    if (!isCreateOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCreateOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isCreateOpen])

  const documentLabels = Object.fromEntries(documentTypes.map((dt) => [dt.value, dt.label]))

  return (
    <ProjectShell project={project}>
      <section className="panel">
        <div className="section__header row-between">
          <div>
            <h2 className="section__title">Viajeros ({travelers.length})</h2>
            <p className="section__description">
              Documentos obligatorios para contrato (PII interno, oculto en la vista pública).
            </p>
          </div>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => {
              setEditingId(null)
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
              {travelers.map((t) =>
                editingId === t.id ? (
                  <Form
                    key={t.id}
                    route="travelers.update"
                    routeParams={{ projectId: project.id, id: t.id }}
                    onSuccess={() => setEditingId(null)}
                  >
                    {({ errors, processing }) => (
                      <div className="card-item stack-sm">
                        <div className="row-between">
                          <strong>Editar viajero</strong>
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => setEditingId(null)}
                          >
                            <X size={14} /> Cancelar
                          </button>
                        </div>
                        <TravelerFields
                          defaults={t}
                          documentTypes={documentTypes}
                          errors={errors}
                        />
                        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="submit"
                            className="btn btn--primary btn--sm"
                            disabled={processing}
                          >
                            <Check size={14} /> {processing ? 'Guardando…' : 'Guardar cambios'}
                          </button>
                        </div>
                      </div>
                    )}
                  </Form>
                ) : (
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
                    <div className="row-wrap">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => setEditingId(t.id)}
                        title="Editar viajero"
                      >
                        <Pencil size={14} /> Editar
                      </button>
                      <Form
                        route="travelers.destroy"
                        routeParams={{ projectId: project.id, id: t.id }}
                      >
                        <button
                          type="submit"
                          className="btn btn--secondary btn--sm"
                          title="Eliminar viajero"
                        >
                          <Trash2 size={14} />
                        </button>
                      </Form>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </section>

      {isCreateOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-traveler-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCreateOpen(false)
          }}
        >
          <div className="modal-card stack-md">
            <div className="row-between">
              <h3 id="create-traveler-title" className="section__title">
                Nuevo viajero
              </h3>
              <button
                type="button"
                className="iconbtn"
                onClick={() => setIsCreateOpen(false)}
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>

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
                    <button
                      type="submit"
                      className="btn btn--primary btn--sm"
                      disabled={processing}
                    >
                      <Plus size={14} /> {processing ? 'Agregando…' : 'Agregar viajero'}
                    </button>
                  </div>
                </div>
              )}
            </Form>
          </div>
        </div>
      )}
    </ProjectShell>
  )
}

ProjectTravelers.layout = [AppLayout]

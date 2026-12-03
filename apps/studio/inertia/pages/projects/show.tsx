import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { type ProjectHeaderDto, type ProposalDetailDto } from './preview'
import { FileText, Plus, Trash2 } from 'lucide-react'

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

type ProposalSummaryDto = {
  id: string
  version: number
  roomsCount: number
  createdAt: string
  stagesCount: number
  isActive: boolean
}

type CatalogsDto = {
  projectStatuses: string[]
  documentTypes: string[]
  platformTypes: string[]
  refundablePolicies: string[]
}

export default function ProjectShow({
  project,
  travelers,
  proposals,
  selectedProposal,
  catalogs,
}: InertiaProps<{
  project: ProjectHeaderDto
  travelers: TravelerDto[]
  proposals: ProposalSummaryDto[]
  selectedProposal: ProposalDetailDto | null
  catalogs: CatalogsDto
}>) {
  return (
    <Page
      title={project.name}
      description={`${project.startDate} al ${project.endDate} · ${project.occupancy.adults} adultos, ${project.occupancy.children} niños, ${project.occupancy.infants} bebés`}
      actions={
        <div className="row-wrap">
          <Link route="projects.index" className="btn btn--secondary btn--sm">
            Volver
          </Link>
          {selectedProposal && (
            <Link
              route="proposals.preview"
              routeParams={{ projectId: project.id, id: selectedProposal.id }}
              className="btn btn--primary btn--sm"
            >
              <FileText size={14} /> Vista HTML / PDF
            </Link>
          )}
        </div>
      }
    >
      <div className="stack-md">
        {/* Proyecto */}
        <section className="panel">
          <div className="section__header row-between">
            <div>
              <h2 className="section__title">Datos del proyecto</h2>
            </div>
            <Form route="projects.destroy" routeParams={{ id: project.id }}>
              <button type="submit" className="btn btn--secondary btn--sm">
                <Trash2 size={14} /> Eliminar proyecto
              </button>
            </Form>
          </div>
          <div className="section__body">
            <Form route="projects.update" routeParams={{ id: project.id }}>
              {({ errors, processing }) => (
                <div className="stack-sm">
                  <div className="grid-3">
                    <div className="field">
                      <label className="field__label" htmlFor="p-name">
                        Nombre
                      </label>
                      <input
                        id="p-name"
                        name="name"
                        defaultValue={project.name}
                        className="field__input"
                        required
                      />
                      {errors.name && <span className="field__error">{errors.name}</span>}
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="p-start">
                        Inicio
                      </label>
                      <input
                        id="p-start"
                        name="startDate"
                        type="date"
                        defaultValue={project.startDate}
                        className="field__input"
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="p-end">
                        Fin
                      </label>
                      <input
                        id="p-end"
                        name="endDate"
                        type="date"
                        defaultValue={project.endDate}
                        className="field__input"
                        required
                      />
                      {errors.endDate && <span className="field__error">{errors.endDate}</span>}
                    </div>
                  </div>
                  <div className="row-between">
                    <div className="field" style={{ minWidth: 180 }}>
                      <label className="field__label" htmlFor="p-status">
                        Estado
                      </label>
                      <select
                        id="p-status"
                        name="status"
                        defaultValue={project.status}
                        className="field__input"
                      >
                        {catalogs.projectStatuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button type="submit" className="btn btn--secondary" disabled={processing}>
                      Guardar proyecto
                    </button>
                  </div>
                </div>
              )}
            </Form>
          </div>
        </section>

        {/* Viajeros */}
        <section className="panel">
          <div className="section__header">
            <h2 className="section__title">Viajeros ({travelers.length})</h2>
            <p className="section__description">
              Documentos obligatorios (PII interno, oculto en la vista pública de propuesta).
            </p>
          </div>
          <div className="section__body">
            {travelers.length > 0 && (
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
                        Nac: {t.birthDate} · {t.documentType}: {t.documentNumber}
                      </div>
                    </div>
                    <Form
                      route="travelers.destroy"
                      routeParams={{ projectId: project.id, id: t.id }}
                    >
                      <button type="submit" className="btn btn--secondary btn--sm">
                        <Trash2 size={14} />
                      </button>
                    </Form>
                  </div>
                ))}
              </div>
            )}

            <Form route="travelers.store" routeParams={{ projectId: project.id }} resetOnSuccess>
              {({ errors, processing }) => (
                <div className="card-item stack-sm">
                  <strong>Agregar viajero</strong>
                  <div className="grid-3">
                    <div className="field">
                      <label className="field__label">Primer nombre *</label>
                      <input name="firstName" className="field__input" required />
                    </div>
                    <div className="field">
                      <label className="field__label">Segundo nombre</label>
                      <input name="middleName" className="field__input" />
                    </div>
                    <div className="field">
                      <label className="field__label">Apellido paterno *</label>
                      <input name="paternalSurname" className="field__input" required />
                    </div>
                    <div className="field">
                      <label className="field__label">Apellido materno</label>
                      <input name="maternalSurname" className="field__input" />
                    </div>
                    <div className="field">
                      <label className="field__label">Fecha nacimiento *</label>
                      <input name="birthDate" type="date" className="field__input" required />
                    </div>
                    <div className="field">
                      <label className="field__label">Tipo doc. *</label>
                      <select name="documentType" className="field__input" defaultValue="passport">
                        {catalogs.documentTypes.map((dt) => (
                          <option key={dt} value={dt}>
                            {dt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="row-between">
                    <div className="field" style={{ flex: 1, maxWidth: 320 }}>
                      <label className="field__label">Número documento *</label>
                      <input name="documentNumber" className="field__input" required />
                      {errors.documentNumber && (
                        <span className="field__error">{errors.documentNumber}</span>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="btn btn--primary btn--sm"
                      disabled={processing}
                    >
                      <Plus size={14} /> Agregar viajero
                    </button>
                  </div>
                </div>
              )}
            </Form>
          </div>
        </section>

        {/* Propuestas */}
        <section className="panel">
          <div className="section__header row-between">
            <div>
              <h2 className="section__title">Propuestas ({proposals.length})</h2>
              <p className="section__description">
                Histórico de propuestas del proyecto; solo una puede estar activa.
              </p>
            </div>
            <Form route="proposals.store" routeParams={{ projectId: project.id }}>
              {({ processing }) => (
                <div className="row-wrap">
                  <input
                    name="roomsCount"
                    type="number"
                    min={1}
                    defaultValue={1}
                    className="field__input"
                    style={{ width: 80, height: 34 }}
                    title="Habitaciones"
                  />
                  <button type="submit" className="btn btn--primary btn--sm" disabled={processing}>
                    <Plus size={14} /> Nueva propuesta
                  </button>
                </div>
              )}
            </Form>
          </div>

          <div className="section__body">
            {proposals.length > 0 && (
              <div className="row-wrap">
                {proposals.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${project.id}?proposal=${p.id}`}
                    className={`btn btn--sm ${
                      selectedProposal?.id === p.id ? 'btn--primary' : 'btn--secondary'
                    }`}
                  >
                    v{p.version} ({p.stagesCount} etapas)
                    {p.isActive && ' · Activa'}
                  </Link>
                ))}
              </div>
            )}

            {selectedProposal && (
              <div className="stack-md">
                <div className="card-item stack-sm">
                  <div className="row-between">
                    <strong>Configuración de propuesta</strong>
                    {project.activeProposalId !== selectedProposal.id ? (
                      <Form
                        route="proposals.activate"
                        routeParams={{ projectId: project.id, id: selectedProposal.id }}
                      >
                        <button type="submit" className="btn btn--secondary btn--sm">
                          Marcar como activa
                        </button>
                      </Form>
                    ) : (
                      <span className="badge badge--ok">Propuesta activa</span>
                    )}
                  </div>
                  <Form
                    route="proposals.update"
                    routeParams={{ projectId: project.id, id: selectedProposal.id }}
                  >
                    {({ processing }) => (
                      <div className="stack-sm">
                        <div className="grid-2">
                          <div className="field">
                            <label className="field__label">Habitaciones</label>
                            <input
                              name="roomsCount"
                              type="number"
                              min={1}
                              defaultValue={selectedProposal.roomsCount}
                              className="field__input"
                              required
                            />
                          </div>
                          <div className="field">
                            <label className="field__label">
                              Notas al pie (1 línea por viñeta)
                            </label>
                            <textarea
                              name="notesText"
                              defaultValue={selectedProposal.notes.join('\n')}
                              className="field__input"
                            />
                          </div>
                        </div>
                        <div>
                          <button
                            type="submit"
                            className="btn btn--secondary btn--sm"
                            disabled={processing}
                          >
                            Guardar propuesta
                          </button>
                        </div>
                      </div>
                    )}
                  </Form>
                </div>

                {/* Etapas */}
                <Form
                  route="stages.store"
                  routeParams={{ proposalId: selectedProposal.id }}
                  resetOnSuccess
                >
                  {({ errors, processing }) => (
                    <div className="card-item stack-sm">
                      <strong>Agregar etapa (orden lineal, sin traslapes)</strong>
                      <div className="grid-3">
                        <div className="field">
                          <label className="field__label">Ciudad *</label>
                          <input
                            name="city"
                            placeholder="Madrid"
                            className="field__input"
                            required
                          />
                        </div>
                        <div className="field">
                          <label className="field__label">Check-in *</label>
                          <input name="checkIn" type="date" className="field__input" required />
                          {errors.checkIn && <span className="field__error">{errors.checkIn}</span>}
                        </div>
                        <div className="field">
                          <label className="field__label">Check-out *</label>
                          <input name="checkOut" type="date" className="field__input" required />
                          {errors.checkOut && (
                            <span className="field__error">{errors.checkOut}</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <button
                          type="submit"
                          className="btn btn--primary btn--sm"
                          disabled={processing}
                        >
                          <Plus size={14} /> Agregar etapa
                        </button>
                      </div>
                    </div>
                  )}
                </Form>

                {selectedProposal.stages.map((stage) => (
                  <div key={stage.id} className="card-item stack-md">
                    <div className="row-between">
                      <div>
                        <strong>
                          {stage.city} ({stage.nights} noches)
                        </strong>
                        <div className="field__hint">
                          {stage.checkIn} al {stage.checkOut}
                          {stage.budgetRanges.length > 0 &&
                            ` · Rango: ${stage.budgetRanges
                              .map((r) => `${r.currency} ${r.min}–${r.max}`)
                              .join(' | ')}`}
                        </div>
                      </div>
                      <Form
                        route="stages.destroy"
                        routeParams={{ proposalId: selectedProposal.id, id: stage.id }}
                      >
                        <button type="submit" className="btn btn--secondary btn--sm">
                          <Trash2 size={14} />
                        </button>
                      </Form>
                    </div>

                    {stage.lodgingOptions.map((opt) => (
                      <div key={opt.id} className="card-item stack-sm">
                        <div className="row-between">
                          <div className="row-wrap">
                            <strong>{opt.name}</strong>
                            <span className="badge">{opt.platform}</span>
                            {opt.rating !== null && <span className="badge">{opt.rating}/10</span>}
                          </div>
                          <div className="row-wrap">
                            <strong>
                              {opt.totalCurrency} {opt.totalAmount.toFixed(2)}
                            </strong>
                            <span className="field__hint">
                              ({opt.totalCurrency} {opt.nightlyAmount.toFixed(2)}/noche)
                            </span>
                            <Form
                              route="lodging_options.destroy"
                              routeParams={{ stageId: stage.id, id: opt.id }}
                            >
                              <button type="submit" className="btn btn--secondary btn--sm">
                                <Trash2 size={13} />
                              </button>
                            </Form>
                          </div>
                        </div>
                        {opt.locationReference && (
                          <div className="field__hint">{opt.locationReference}</div>
                        )}
                        <p style={{ fontSize: 13.5 }}>{opt.description}</p>
                        <div className="row-wrap field__hint">
                          <span>Reembolsable: {opt.refundable}</span>
                          <span>Desayuno: {opt.breakfastIncluded ? 'Sí' : 'No'}</span>
                          <span>Impuestos incl.: {opt.taxesIncluded ? 'Sí' : 'No'}</span>
                          {opt.localTaxAmount !== null && (
                            <span>
                              Imp. destino: {opt.localTaxCurrency} {opt.localTaxAmount}
                            </span>
                          )}
                          <a href={opt.sourceUrl} target="_blank" rel="noreferrer" className="il">
                            Ver publicación
                          </a>
                        </div>
                        {opt.images.length > 0 && (
                          <div className="thumb-grid">
                            {opt.images.map((src, i) => (
                              <img key={i} src={src} alt={`${opt.name} ${i + 1}`} loading="lazy" />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}

                    <Form
                      route="lodging_options.store"
                      routeParams={{ stageId: stage.id }}
                      resetOnSuccess
                    >
                      {({ errors, processing }) => (
                        <div className="card-item stack-sm">
                          <strong>Agregar opción de alojamiento en {stage.city}</strong>
                          <div className="grid-3">
                            <div className="field">
                              <label className="field__label">Nombre *</label>
                              <input name="name" className="field__input" required />
                            </div>
                            <div className="field">
                              <label className="field__label">Plataforma *</label>
                              <select
                                name="platform"
                                className="field__input"
                                defaultValue="BOOKING"
                              >
                                {catalogs.platformTypes.map((pt) => (
                                  <option key={pt} value={pt}>
                                    {pt}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="field">
                              <label className="field__label">Zona / referencia</label>
                              <input
                                name="locationReference"
                                placeholder="Puerta del Sol"
                                className="field__input"
                              />
                            </div>
                            <div className="field">
                              <label className="field__label">Rating (1-10)</label>
                              <input
                                name="rating"
                                type="number"
                                step="0.1"
                                min={1}
                                max={10}
                                className="field__input"
                              />
                            </div>
                            <div className="field">
                              <label className="field__label">Monto total *</label>
                              <input
                                name="totalAmount"
                                type="number"
                                step="0.01"
                                min={0}
                                className="field__input"
                                required
                              />
                            </div>
                            <div className="field">
                              <label className="field__label">Moneda *</label>
                              <input
                                name="totalCurrency"
                                defaultValue="USD"
                                maxLength={3}
                                className="field__input"
                                required
                              />
                            </div>
                            <div className="field">
                              <label className="field__label">Reembolsable *</label>
                              <select name="refundable" className="field__input" defaultValue="yes">
                                {catalogs.refundablePolicies.map((rp) => (
                                  <option key={rp} value={rp}>
                                    {rp}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="field">
                              <label className="field__label">Imp. destino (monto)</label>
                              <input
                                name="localTaxAmount"
                                type="number"
                                step="0.01"
                                min={0}
                                className="field__input"
                              />
                            </div>
                            <div className="field">
                              <label className="field__label">Imp. destino (moneda)</label>
                              <input
                                name="localTaxCurrency"
                                placeholder="EUR"
                                maxLength={3}
                                className="field__input"
                              />
                            </div>
                          </div>
                          <div className="grid-2">
                            <div className="field">
                              <label className="field__label">URL publicación *</label>
                              <input
                                name="sourceUrl"
                                type="url"
                                className="field__input"
                                required
                              />
                              {errors.sourceUrl && (
                                <span className="field__error">{errors.sourceUrl}</span>
                              )}
                            </div>
                            <div className="field">
                              <label className="field__label">
                                Imágenes (1–4 URLs, una por línea) *
                              </label>
                              <textarea name="imagesText" className="field__input" required />
                              {errors.imagesText && (
                                <span className="field__error">{errors.imagesText}</span>
                              )}
                            </div>
                          </div>
                          <div className="field">
                            <label className="field__label">Descripción *</label>
                            <textarea name="description" className="field__input" required />
                          </div>
                          <div className="row-between">
                            <div className="row-wrap">
                              <label className="check-row">
                                <input type="checkbox" name="breakfastIncluded" />
                                Desayuno incluido
                              </label>
                              <label className="check-row">
                                <input type="checkbox" name="taxesIncluded" defaultChecked />
                                Impuestos incluidos
                              </label>
                            </div>
                            <button
                              type="submit"
                              className="btn btn--secondary btn--sm"
                              disabled={processing}
                            >
                              <Plus size={14} /> Agregar opción
                            </button>
                          </div>
                        </div>
                      )}
                    </Form>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </Page>
  )
}

ProjectShow.layout = [AppLayout]

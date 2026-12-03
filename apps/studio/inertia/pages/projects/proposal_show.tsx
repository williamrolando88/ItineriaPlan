import AppLayout from '~/layouts/app'
import ProjectShell from '~/components/project_shell'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { type ProjectHeaderDto, type ProposalDetailDto } from './preview'
import { ArrowLeft, FileText, Plus, Trash2 } from 'lucide-react'

type ProposalPageDto = ProposalDetailDto & {
  version: number
  isActive: boolean
}

type CatalogsDto = {
  platformTypes: string[]
  refundablePolicies: string[]
}

export default function ProposalShow({
  project,
  proposal,
  catalogs,
}: InertiaProps<{
  project: ProjectHeaderDto
  proposal: ProposalPageDto
  catalogs: CatalogsDto
}>) {
  return (
    <ProjectShell project={project} activeProposalId={proposal.id}>
      <section className="panel stack-md">
        <div className="row-between">
          <div className="stack-sm" style={{ gap: 4 }}>
            <Link
              route="projects.show"
              routeParams={{ id: project.id }}
              className="il row-wrap"
              style={{ fontSize: 13, width: 'fit-content' }}
            >
              <ArrowLeft size={13} /> Volver a propuestas
            </Link>
            <div className="row-wrap">
              <h2 className="section__title">Propuesta v{proposal.version}</h2>
              {proposal.isActive && <span className="badge badge--ok">Activa</span>}
            </div>
            <p className="section__description">
              {proposal.roomsCount} {proposal.roomsCount === 1 ? 'habitación' : 'habitaciones'} ·{' '}
              {proposal.stages.length} {proposal.stages.length === 1 ? 'etapa' : 'etapas'}
            </p>
          </div>
          <Link
            route="proposals.preview"
            routeParams={{ projectId: project.id, id: proposal.id }}
            className="btn btn--secondary btn--sm"
          >
            <FileText size={14} /> Vista HTML / PDF
          </Link>
        </div>

        {/* Etapas */}
        <Form route="stages.store" routeParams={{ proposalId: proposal.id }} resetOnSuccess>
          {({ errors, processing }) => (
            <div className="card-item stack-sm">
              <strong>Agregar etapa (orden lineal, sin traslapes)</strong>
              <div className="grid-3">
                <div className="field">
                  <label className="field__label">Ciudad *</label>
                  <input name="city" placeholder="Madrid" className="field__input" required />
                </div>
                <div className="field">
                  <label className="field__label">Check-in *</label>
                  <input name="checkIn" type="date" className="field__input" required />
                  {errors.checkIn && <span className="field__error">{errors.checkIn}</span>}
                </div>
                <div className="field">
                  <label className="field__label">Check-out *</label>
                  <input name="checkOut" type="date" className="field__input" required />
                  {errors.checkOut && <span className="field__error">{errors.checkOut}</span>}
                </div>
              </div>
              <div>
                <button type="submit" className="btn btn--primary btn--sm" disabled={processing}>
                  <Plus size={14} /> Agregar etapa
                </button>
              </div>
            </div>
          )}
        </Form>

        {proposal.stages.map((stage) => (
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
              <Form route="stages.destroy" routeParams={{ proposalId: proposal.id, id: stage.id }}>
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

            <Form route="lodging_options.store" routeParams={{ stageId: stage.id }} resetOnSuccess>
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
                      <select name="platform" className="field__input" defaultValue="BOOKING">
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
                      <input name="sourceUrl" type="url" className="field__input" required />
                      {errors.sourceUrl && <span className="field__error">{errors.sourceUrl}</span>}
                    </div>
                    <div className="field">
                      <label className="field__label">Imágenes (1–4 URLs, una por línea) *</label>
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
      </section>
    </ProjectShell>
  )
}

ProposalShow.layout = [AppLayout]

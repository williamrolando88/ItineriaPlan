import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { Printer } from 'lucide-react'

export type OccupancySummary = {
  adults: number
  children: number
  infants: number
  total: number
}

export type CurrencyRange = {
  currency: string
  min: number
  max: number
}

export type LodgingOptionDto = {
  id: string
  platform: string
  name: string
  locationReference: string | null
  rating: number | null
  description: string
  sourceUrl: string
  images: string[]
  refundable: string
  breakfastIncluded: boolean
  totalAmount: number
  totalCurrency: string
  nightlyAmount: number
  taxesIncluded: boolean
  localTaxAmount: number | null
  localTaxCurrency: string | null
}

export type StageDto = {
  id: string
  city: string
  checkIn: string
  checkOut: string
  nights: number
  budgetRanges: CurrencyRange[]
  lodgingOptions: LodgingOptionDto[]
}

export type ProposalDetailDto = {
  id: string
  roomsCount: number
  notes: string[]
  createdAt: string
  stages: StageDto[]
  consolidatedTotals: CurrencyRange[]
}

export type ProjectHeaderDto = {
  id: string
  name: string
  status: string
  startDate: string
  endDate: string
  activeProposalId: string | null
  occupancy: OccupancySummary
}

export default function ProposalPreview({
  project,
  proposal,
}: InertiaProps<{ project: ProjectHeaderDto; proposal: ProposalDetailDto }>) {
  return (
    <Page
      title={`Propuesta de alojamiento — ${project.name}`}
      description={`${project.startDate} al ${project.endDate} · ${proposal.roomsCount} habitación(es) · ${project.occupancy.adults} adultos, ${project.occupancy.children} niños, ${project.occupancy.infants} bebés`}
      actions={
        <div className="row-wrap no-print">
          <Link
            route="proposals.show"
            routeParams={{ projectId: project.id, id: proposal.id }}
            className="btn btn--secondary btn--sm"
          >
            Volver al editor
          </Link>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => window.print()}>
            <Printer size={14} /> Imprimir / Guardar PDF
          </button>
        </div>
      }
    >
      <div className="stack-md">
        {proposal.consolidatedTotals.length > 0 && (
          <section className="panel">
            <h2 className="section__title">Consolidado estimado de alojamiento</h2>
            <p className="field__hint" style={{ marginTop: 4 }}>
              Suma de rangos mínimo y máximo por etapa en la misma moneda:
            </p>
            <div className="row-wrap" style={{ marginTop: 10 }}>
              {proposal.consolidatedTotals.map((total) => (
                <span key={total.currency} className="badge">
                  {total.currency} {total.min.toFixed(2)} – {total.max.toFixed(2)}
                </span>
              ))}
            </div>
          </section>
        )}

        {proposal.stages.map((stage, index) => (
          <section key={stage.id} className="panel stack-md">
            <div className="row-between">
              <div>
                <h2 className="section__title">
                  Etapa {index + 1}: {stage.city}
                </h2>
                <p className="section__description">
                  {stage.checkIn} al {stage.checkOut} · {stage.nights} noche(s)
                </p>
              </div>
              {stage.budgetRanges.length > 0 && (
                <div className="row-wrap">
                  {stage.budgetRanges.map((r) => (
                    <span key={r.currency} className="badge">
                      {r.currency} {r.min.toFixed(2)} – {r.max.toFixed(2)}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {stage.lodgingOptions.map((opt) => (
              <article key={opt.id} className="card-item stack-sm">
                <div className="row-between">
                  <div>
                    <strong>{opt.name}</strong>
                    {opt.locationReference && (
                      <div className="field__hint">{opt.locationReference}</div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong>
                      {opt.totalCurrency} {opt.totalAmount.toFixed(2)}
                    </strong>
                    <div className="field__hint">
                      {opt.totalCurrency} {opt.nightlyAmount.toFixed(2)} / noche
                    </div>
                  </div>
                </div>

                {opt.images.length > 0 && (
                  <div className="thumb-grid">
                    {opt.images.map((src, i) => (
                      <img key={i} src={src} alt={`${opt.name} ${i + 1}`} />
                    ))}
                  </div>
                )}

                <p style={{ fontSize: 13.5 }}>{opt.description}</p>

                <div className="row-wrap field__hint">
                  <span>Plataforma: {opt.platform}</span>
                  {opt.rating !== null && <span>Valoración: {opt.rating}/10</span>}
                  <span>Reembolsable: {opt.refundable}</span>
                  <span>Desayuno: {opt.breakfastIncluded ? 'Incluido' : 'No incluido'}</span>
                  <span>Impuestos: {opt.taxesIncluded ? 'Incluidos' : 'No incluidos'}</span>
                  {opt.localTaxAmount !== null && (
                    <span>
                      Impuesto local en destino: {opt.localTaxCurrency} {opt.localTaxAmount}
                    </span>
                  )}
                  <a href={opt.sourceUrl} target="_blank" rel="noreferrer" className="il">
                    Ver alojamiento
                  </a>
                </div>
              </article>
            ))}
          </section>
        ))}

        {proposal.notes.length > 0 && (
          <section className="panel">
            <h2 className="section__title">Notas importantes</h2>
            <ul style={{ paddingLeft: 20, marginTop: 10 }} className="stack-sm">
              {proposal.notes.map((note, idx) => (
                <li key={idx} style={{ fontSize: 13.5 }}>
                  {note}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Page>
  )
}

ProposalPreview.layout = [AppLayout]

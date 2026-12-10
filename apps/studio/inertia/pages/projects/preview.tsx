import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { ArrowLeft, Printer } from 'lucide-react'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'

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
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button asChild variant="secondary" size="sm">
            <Link route="proposals.show" routeParams={{ projectId: project.id, id: proposal.id }}>
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Volver al editor
            </Link>
          </Button>
          <Button type="button" size="sm" onClick={() => window.print()}>
            <Printer className="size-3.5" aria-hidden="true" />
            Imprimir / Guardar PDF
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {proposal.consolidatedTotals.length > 0 && (
          <Card className="print:break-inside-avoid print:border-zinc-300">
            <CardHeader>
              <CardTitle>Consolidado estimado de alojamiento</CardTitle>
              <CardDescription>
                Suma de rangos mínimo y máximo por etapa en la misma moneda:
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {proposal.consolidatedTotals.map((total) => (
                <Badge key={total.currency} variant="brand" className="font-mono tabular-nums">
                  {total.currency} {total.min.toFixed(2)} – {total.max.toFixed(2)}
                </Badge>
              ))}
            </CardContent>
          </Card>
        )}

        {proposal.stages.map((stage, index) => (
          <Card key={stage.id} className="print:border-zinc-300">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
              <div className="space-y-1">
                <CardTitle>
                  Etapa {index + 1}: {stage.city}
                </CardTitle>
                <CardDescription className="tabular-nums">
                  {stage.checkIn} al {stage.checkOut} · {stage.nights} noche(s)
                </CardDescription>
              </div>
              {stage.budgetRanges.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {stage.budgetRanges.map((r) => (
                    <Badge key={r.currency} className="font-mono tabular-nums">
                      {r.currency} {r.min.toFixed(2)} – {r.max.toFixed(2)}
                    </Badge>
                  ))}
                </div>
              )}
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              {stage.lodgingOptions.map((opt) => (
                <article
                  key={opt.id}
                  className="flex flex-col gap-3 rounded-md border border-border bg-background/50 p-4 print:break-inside-avoid print:border-zinc-300"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <strong className="text-sm font-semibold text-foreground">{opt.name}</strong>
                      {opt.locationReference && (
                        <div className="text-xs text-muted-foreground">{opt.locationReference}</div>
                      )}
                    </div>
                    <div className="text-right tabular-nums">
                      <strong className="text-sm font-semibold text-foreground">
                        {opt.totalCurrency} {opt.totalAmount.toFixed(2)}
                      </strong>
                      <div className="text-xs text-muted-foreground">
                        {opt.totalCurrency} {opt.nightlyAmount.toFixed(2)} / noche
                      </div>
                    </div>
                  </div>

                  {opt.images.length > 0 && (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
                      {opt.images.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt={`${opt.name} ${i + 1}`}
                          className="h-21.5 w-full rounded-sm border border-border object-cover"
                        />
                      ))}
                    </div>
                  )}

                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    {opt.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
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
                    <a
                      href={opt.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-brand underline decoration-border underline-offset-4 hover:text-brand-hover"
                    >
                      Ver alojamiento
                    </a>
                  </div>
                </article>
              ))}
            </CardContent>
          </Card>
        ))}

        {proposal.notes.length > 0 && (
          <Card className="print:break-inside-avoid print:border-zinc-300">
            <CardHeader>
              <CardTitle>Notas importantes</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-1.5 pl-5 text-[13.5px] text-ink-secondary">
                {proposal.notes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </Page>
  )
}

ProposalPreview.layout = [AppLayout]

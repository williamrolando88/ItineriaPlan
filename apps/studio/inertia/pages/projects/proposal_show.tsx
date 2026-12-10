import AppLayout from '~/layouts/app'
import ProjectShell from '~/components/project_shell'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { type ProjectHeaderDto, type ProposalDetailDto } from './preview'
import { ArrowLeft, FileText, Plus, Trash2 } from 'lucide-react'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Textarea } from '~/components/ui/textarea'

type ProposalPageDto = ProposalDetailDto & {
  version: number
  isActive: boolean
}

type CatalogsDto = {
  platformTypes: string[]
  refundablePolicies: string[]
}

const selectClass =
  'flex h-10 w-full rounded-md border border-input bg-field px-3 text-sm text-foreground transition-colors focus-visible:border-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25'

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
    <ProjectShell project={project}>
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 space-y-0">
          <div className="space-y-1.5">
            <Link
              route="projects.show"
              routeParams={{ id: project.id }}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Volver a propuestas
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Propuesta v{proposal.version}</CardTitle>
              {proposal.isActive && <Badge variant="brand">Activa</Badge>}
            </div>
            <CardDescription className="tabular-nums">
              {proposal.roomsCount} {proposal.roomsCount === 1 ? 'habitación' : 'habitaciones'} ·{' '}
              {proposal.stages.length} {proposal.stages.length === 1 ? 'etapa' : 'etapas'}
            </CardDescription>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link
              route="proposals.preview"
              routeParams={{ projectId: project.id, id: proposal.id }}
            >
              <FileText className="size-3.5" aria-hidden="true" />
              Vista HTML / PDF
            </Link>
          </Button>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          {/* Etapas */}
          <Form route="stages.store" routeParams={{ proposalId: proposal.id }} resetOnSuccess>
            {({ errors, processing }) => (
              <div className="flex flex-col gap-3.5 rounded-md border border-border bg-background/55 p-4">
                <strong className="text-sm font-semibold text-foreground">
                  Agregar etapa (orden lineal, sin traslapes)
                </strong>
                <div className="grid gap-3.5 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="stage-city">Ciudad *</Label>
                    <Input id="stage-city" name="city" placeholder="Madrid" required />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="stage-checkin">Check-in *</Label>
                    <Input
                      id="stage-checkin"
                      name="checkIn"
                      type="date"
                      aria-invalid={errors.checkIn ? 'true' : 'false'}
                      required
                    />
                    {errors.checkIn && (
                      <span className="text-[12.5px] text-destructive">{errors.checkIn}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="stage-checkout">Check-out *</Label>
                    <Input
                      id="stage-checkout"
                      name="checkOut"
                      type="date"
                      aria-invalid={errors.checkOut ? 'true' : 'false'}
                      required
                    />
                    {errors.checkOut && (
                      <span className="text-[12.5px] text-destructive">{errors.checkOut}</span>
                    )}
                  </div>
                </div>
                <div>
                  <Button type="submit" size="sm" disabled={processing}>
                    <Plus className="size-3.5" aria-hidden="true" />
                    Agregar etapa
                  </Button>
                </div>
              </div>
            )}
          </Form>

          {proposal.stages.map((stage) => (
            <div
              key={stage.id}
              className="flex flex-col gap-4 rounded-md border border-border bg-background/40 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <strong className="text-sm font-semibold text-foreground">
                    {stage.city} ({stage.nights} noches)
                  </strong>
                  <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {stage.checkIn} al {stage.checkOut}
                    {stage.budgetRanges.length > 0 &&
                      ` · Rango: ${stage.budgetRanges
                        .map((r) => `${r.currency} ${r.min}–${r.max}`)
                        .join(' | ')}`}
                  </div>
                </div>
                <Form
                  route="stages.destroy"
                  routeParams={{ proposalId: proposal.id, id: stage.id }}
                >
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    aria-label={`Eliminar etapa ${stage.city}`}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </Form>
              </div>

              {stage.lodgingOptions.map((opt) => (
                <div
                  key={opt.id}
                  className="flex flex-col gap-2.5 rounded-md border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm font-semibold text-foreground">{opt.name}</strong>
                      <Badge>{opt.platform}</Badge>
                      {opt.rating !== null && (
                        <Badge variant="brand" className="font-mono tabular-nums">
                          {opt.rating}/10
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 tabular-nums">
                      <strong className="text-sm font-semibold text-foreground">
                        {opt.totalCurrency} {opt.totalAmount.toFixed(2)}
                      </strong>
                      <span className="text-xs text-muted-foreground">
                        ({opt.totalCurrency} {opt.nightlyAmount.toFixed(2)}/noche)
                      </span>
                      <Form
                        route="lodging_options.destroy"
                        routeParams={{ stageId: stage.id, id: opt.id }}
                      >
                        <Button
                          type="submit"
                          variant="secondary"
                          size="sm"
                          aria-label={`Eliminar ${opt.name}`}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </Form>
                    </div>
                  </div>
                  {opt.locationReference && (
                    <div className="text-xs text-muted-foreground">{opt.locationReference}</div>
                  )}
                  <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                    {opt.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>Reembolsable: {opt.refundable}</span>
                    <span>Desayuno: {opt.breakfastIncluded ? 'Sí' : 'No'}</span>
                    <span>Impuestos incl.: {opt.taxesIncluded ? 'Sí' : 'No'}</span>
                    {opt.localTaxAmount !== null && (
                      <span>
                        Imp. destino: {opt.localTaxCurrency} {opt.localTaxAmount}
                      </span>
                    )}
                    <a
                      href={opt.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-brand underline decoration-border underline-offset-4 hover:text-brand-hover"
                    >
                      Ver publicación
                    </a>
                  </div>
                  {opt.images.length > 0 && (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
                      {opt.images.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt={`${opt.name} ${i + 1}`}
                          loading="lazy"
                          className="h-21.5 w-full rounded-sm border border-border object-cover"
                        />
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
                  <div className="flex flex-col gap-3.5 rounded-md border border-border bg-card p-4">
                    <strong className="text-sm font-semibold text-foreground">
                      Agregar opción de alojamiento en {stage.city}
                    </strong>
                    <div className="grid gap-3.5 sm:grid-cols-3">
                      <div className="flex flex-col gap-1.5">
                        <Label>Nombre *</Label>
                        <Input name="name" required />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Plataforma *</Label>
                        <select name="platform" className={selectClass} defaultValue="BOOKING">
                          {catalogs.platformTypes.map((pt) => (
                            <option key={pt} value={pt}>
                              {pt}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Zona / referencia</Label>
                        <Input name="locationReference" placeholder="Puerta del Sol" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Rating (1-10)</Label>
                        <Input name="rating" type="number" step="0.1" min={1} max={10} />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Monto total *</Label>
                        <Input name="totalAmount" type="number" step="0.01" min={0} required />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Moneda *</Label>
                        <Input name="totalCurrency" defaultValue="USD" maxLength={3} required />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Reembolsable *</Label>
                        <select name="refundable" className={selectClass} defaultValue="yes">
                          {catalogs.refundablePolicies.map((rp) => (
                            <option key={rp} value={rp}>
                              {rp}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Imp. destino (monto)</Label>
                        <Input name="localTaxAmount" type="number" step="0.01" min={0} />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Imp. destino (moneda)</Label>
                        <Input name="localTaxCurrency" placeholder="EUR" maxLength={3} />
                      </div>
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label>URL publicación *</Label>
                        <Input
                          name="sourceUrl"
                          type="url"
                          aria-invalid={errors.sourceUrl ? 'true' : 'false'}
                          required
                        />
                        {errors.sourceUrl && (
                          <span className="text-[12.5px] text-destructive">{errors.sourceUrl}</span>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Imágenes (1–4 URLs, una por línea) *</Label>
                        <Textarea
                          name="imagesText"
                          aria-invalid={errors.imagesText ? 'true' : 'false'}
                          required
                        />
                        {errors.imagesText && (
                          <span className="text-[12.5px] text-destructive">
                            {errors.imagesText}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label>Descripción *</Label>
                      <Textarea name="description" required />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="inline-flex items-center gap-2 text-[13.5px] text-ink-secondary">
                          <input
                            type="checkbox"
                            name="breakfastIncluded"
                            className="size-4 accent-brand"
                          />
                          Desayuno incluido
                        </label>
                        <label className="inline-flex items-center gap-2 text-[13.5px] text-ink-secondary">
                          <input
                            type="checkbox"
                            name="taxesIncluded"
                            defaultChecked
                            className="size-4 accent-brand"
                          />
                          Impuestos incluidos
                        </label>
                      </div>
                      <Button type="submit" variant="secondary" size="sm" disabled={processing}>
                        <Plus className="size-3.5" aria-hidden="true" />
                        Agregar opción
                      </Button>
                    </div>
                  </div>
                )}
              </Form>
            </div>
          ))}
        </CardContent>
      </Card>
    </ProjectShell>
  )
}

ProposalShow.layout = [AppLayout]

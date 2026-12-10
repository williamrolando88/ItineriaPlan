import { useState } from 'react'
import AppLayout from '~/layouts/app'
import ActionMenu from '~/components/action_menu'
import Modal from '~/components/modal'
import ProjectShell from '~/components/project_shell'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { type ProjectHeaderDto } from './preview'
import { Check, FolderOpen, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { DropdownMenuItem } from '~/components/ui/dropdown_menu'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Textarea } from '~/components/ui/textarea'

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
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="proposal-rooms">Número de habitaciones *</Label>
        <Input
          id="proposal-rooms"
          name="roomsCount"
          type="number"
          min={1}
          max={50}
          defaultValue={defaults?.roomsCount ?? 1}
          aria-invalid={errors.roomsCount ? 'true' : 'false'}
          required
        />
        {errors.roomsCount && (
          <span className="text-[12.5px] text-destructive">{errors.roomsCount}</span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="proposal-notes">Notas al pie (1 línea por viñeta)</Label>
        <Textarea
          id="proposal-notes"
          name="notesText"
          defaultValue={defaults?.notes?.join('\n') ?? ''}
          placeholder="Ej. Check-in desde las 15:00"
          aria-invalid={errors.notesText ? 'true' : 'false'}
        />
        {errors.notesText && (
          <span className="text-[12.5px] text-destructive">{errors.notesText}</span>
        )}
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
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div className="space-y-1">
            <CardTitle>Propuestas ({proposals.length})</CardTitle>
            <CardDescription>Histórico de propuestas del proyecto</CardDescription>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingProposal(null)
              setIsCreateOpen(true)
            }}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Nueva propuesta
          </Button>
        </CardHeader>

        <CardContent>
          {proposals.length === 0 ? (
            <p className="text-pretty text-[13px] text-muted-foreground">
              Todavía no hay propuestas creadas para este proyecto.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {proposals.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border bg-background/50 transition-colors hover:border-brand/50 hover:bg-card"
                >
                  <Link
                    route="proposals.show"
                    routeParams={{ projectId: project.id, id: p.id }}
                    className="flex min-w-0 flex-1 flex-col gap-1.5 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <FolderOpen className="size-4 text-brand" aria-hidden="true" />
                      <strong className="text-sm font-semibold text-foreground">
                        Propuesta v{p.version}
                      </strong>
                      {p.isActive && <Badge variant="brand">Activa</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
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
                    className="pr-3 shrink-0"
                  >
                    {(close) => (
                      <>
                        {!p.isActive && (
                          <Form
                            route="proposals.activate"
                            routeParams={{ projectId: project.id, id: p.id }}
                            onSuccess={close}
                          >
                            <DropdownMenuItem asChild onSelect={(e) => e.preventDefault()}>
                              <button type="submit" className="w-full text-left">
                                <Check aria-hidden="true" /> Marcar como activa
                              </button>
                            </DropdownMenuItem>
                          </Form>
                        )}
                        <DropdownMenuItem
                          onSelect={() => {
                            setIsCreateOpen(false)
                            setEditingProposal(p)
                          }}
                        >
                          <Pencil aria-hidden="true" /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => setDeletingProposal(p)}
                        >
                          <Trash2 aria-hidden="true" /> Eliminar
                        </DropdownMenuItem>
                      </>
                    )}
                  </ActionMenu>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal open={isCreateOpen} title="Nueva propuesta" onClose={() => setIsCreateOpen(false)}>
        <Form
          route="proposals.store"
          routeParams={{ projectId: project.id }}
          resetOnSuccess
          onSuccess={() => setIsCreateOpen(false)}
        >
          {({ errors, processing }) => (
            <div className="flex flex-col gap-5">
              <ProposalFields errors={errors} />
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={processing}>
                  <Plus className="size-3.5" aria-hidden="true" />
                  {processing ? 'Creando…' : 'Crear propuesta'}
                </Button>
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
              <div className="flex flex-col gap-5">
                <ProposalFields defaults={editingProposal} errors={errors} />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingProposal(null)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" size="sm" disabled={processing}>
                    <Check className="size-3.5" aria-hidden="true" />
                    {processing ? 'Guardando…' : 'Guardar cambios'}
                  </Button>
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
          <div className="flex flex-col gap-5">
            <p className="text-sm leading-relaxed text-ink-secondary">
              Esta acción eliminará permanentemente la{' '}
              <strong>Propuesta v{deletingProposal.version}</strong> y todas sus etapas y opciones
              de alojamiento. Esta acción no se puede deshacer.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDeletingProposal(null)}
              >
                Cancelar
              </Button>
              <Form
                route="proposals.destroy"
                routeParams={{ projectId: project.id, id: deletingProposal.id }}
                onSuccess={() => setDeletingProposal(null)}
              >
                {({ processing }) => (
                  <Button type="submit" variant="destructive" size="sm" disabled={processing}>
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    {processing ? 'Eliminando…' : 'Eliminar propuesta'}
                  </Button>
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

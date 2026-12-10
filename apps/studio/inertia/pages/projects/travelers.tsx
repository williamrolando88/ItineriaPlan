import { useState } from 'react'
import { Form } from '@adonisjs/inertia/react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import AppLayout from '~/layouts/app'
import ActionMenu from '~/components/action_menu'
import Modal from '~/components/modal'
import ProjectShell from '~/components/project_shell'
import { type InertiaProps } from '~/types'
import { type ProjectHeaderDto } from '~/pages/projects/preview'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { DropdownMenuItem } from '~/components/ui/dropdown_menu'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'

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

const selectClass =
  'flex h-10 w-full rounded-md border border-input bg-field px-3 text-sm text-foreground transition-colors focus-visible:border-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25'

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
    <div className="grid gap-3.5 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label>Primer nombre *</Label>
        <Input
          name="firstName"
          defaultValue={defaults?.firstName ?? ''}
          aria-invalid={errors.firstName ? 'true' : 'false'}
          required
        />
        {errors.firstName && (
          <span className="text-[12.5px] text-destructive">{errors.firstName}</span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Segundo nombre</Label>
        <Input name="middleName" defaultValue={defaults?.middleName ?? ''} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Apellido paterno *</Label>
        <Input
          name="paternalSurname"
          defaultValue={defaults?.paternalSurname ?? ''}
          aria-invalid={errors.paternalSurname ? 'true' : 'false'}
          required
        />
        {errors.paternalSurname && (
          <span className="text-[12.5px] text-destructive">{errors.paternalSurname}</span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Apellido materno</Label>
        <Input name="maternalSurname" defaultValue={defaults?.maternalSurname ?? ''} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Fecha nacimiento *</Label>
        <Input
          name="birthDate"
          type="date"
          defaultValue={defaults?.birthDate ?? ''}
          aria-invalid={errors.birthDate ? 'true' : 'false'}
          required
        />
        {errors.birthDate && (
          <span className="text-[12.5px] text-destructive">{errors.birthDate}</span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Tipo de documento *</Label>
        <select
          name="documentType"
          className={selectClass}
          defaultValue={defaults?.documentType ?? 'passport'}
        >
          {documentTypes.map((dt) => (
            <option key={dt.value} value={dt.value}>
              {dt.label}
            </option>
          ))}
        </select>
        {errors.documentType && (
          <span className="text-[12.5px] text-destructive">{errors.documentType}</span>
        )}
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label>Número de documento *</Label>
        <Input
          name="documentNumber"
          defaultValue={defaults?.documentNumber ?? ''}
          aria-invalid={errors.documentNumber ? 'true' : 'false'}
          required
        />
        {errors.documentNumber && (
          <span className="text-[12.5px] text-destructive">{errors.documentNumber}</span>
        )}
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
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <CardTitle>Viajeros ({travelers.length})</CardTitle>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingTraveler(null)
              setIsCreateOpen(true)
            }}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Nuevo
          </Button>
        </CardHeader>

        <CardContent>
          {travelers.length === 0 ? (
            <p className="text-pretty text-[13px] text-muted-foreground">
              Todavía no hay viajeros registrados en este proyecto.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {travelers.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border bg-background/50 p-4"
                >
                  <div>
                    <strong className="text-sm font-semibold text-foreground">
                      {[t.firstName, t.middleName, t.paternalSurname, t.maternalSurname]
                        .filter(Boolean)
                        .join(' ')}
                    </strong>
                    <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      Nac: {t.birthDate} · {documentLabels[t.documentType] ?? t.documentType}:{' '}
                      <span className="font-mono">{t.documentNumber}</span>
                    </div>
                  </div>
                  <ActionMenu label={`Opciones de ${t.firstName} ${t.paternalSurname}`}>
                    {() => (
                      <>
                        <DropdownMenuItem
                          onSelect={() => {
                            setIsCreateOpen(false)
                            setEditingTraveler(t)
                          }}
                        >
                          <Pencil aria-hidden="true" /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => setDeletingTraveler(t)}
                        >
                          <Trash2 aria-hidden="true" /> Borrar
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

      <Modal open={isCreateOpen} title="Nuevo viajero" onClose={() => setIsCreateOpen(false)}>
        <Form
          route="travelers.store"
          routeParams={{ projectId: project.id }}
          resetOnSuccess
          onSuccess={() => setIsCreateOpen(false)}
        >
          {({ errors, processing }) => (
            <div className="flex flex-col gap-5">
              <TravelerFields documentTypes={documentTypes} errors={errors} />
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
                  {processing ? 'Agregando…' : 'Agregar viajero'}
                </Button>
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
              <div className="flex flex-col gap-5">
                <TravelerFields
                  defaults={editingTraveler}
                  documentTypes={documentTypes}
                  errors={errors}
                />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingTraveler(null)}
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
        open={deletingTraveler !== null}
        title="Borrar viajero"
        onClose={() => setDeletingTraveler(null)}
      >
        {deletingTraveler && (
          <div className="flex flex-col gap-5">
            <p className="text-sm leading-relaxed text-ink-secondary">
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
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDeletingTraveler(null)}
              >
                Cancelar
              </Button>
              <Form
                route="travelers.destroy"
                routeParams={{ projectId: project.id, id: deletingTraveler.id }}
                onSuccess={() => setDeletingTraveler(null)}
              >
                {({ processing }) => (
                  <Button type="submit" variant="destructive" size="sm" disabled={processing}>
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    {processing ? 'Borrando…' : 'Borrar viajero'}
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

ProjectTravelers.layout = [AppLayout]

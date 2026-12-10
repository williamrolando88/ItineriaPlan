import { Form } from '@adonisjs/inertia/react'
import { Trash2 } from 'lucide-react'
import Modal from '~/components/modal'
import { Button } from '~/components/ui/button'

export default function DeleteProjectModal({
  project,
  onClose,
}: {
  project: { id: string; name: string } | null
  onClose: () => void
}) {
  return (
    <Modal open={project !== null} title="Borrar proyecto" onClose={onClose}>
      {project && (
        <div className="flex flex-col gap-5">
          <p className="text-sm leading-relaxed text-ink-secondary">
            Esta acción eliminará permanentemente el proyecto <strong>{project.name}</strong> y toda
            la información asociada (viajeros, propuestas, etapas y opciones de alojamiento). Esta
            acción no se puede deshacer.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Form route="projects.destroy" routeParams={{ id: project.id }} onSuccess={onClose}>
              {({ processing }) => (
                <Button type="submit" variant="destructive" size="sm" disabled={processing}>
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  {processing ? 'Borrando…' : 'Borrar definitivamente'}
                </Button>
              )}
            </Form>
          </div>
        </div>
      )}
    </Modal>
  )
}

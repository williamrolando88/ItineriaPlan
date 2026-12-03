import { Form } from '@adonisjs/inertia/react'
import { Trash2 } from 'lucide-react'
import Modal from '~/components/modal'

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
        <div className="stack-md">
          <p style={{ fontSize: 14, color: 'var(--ink-2)' }}>
            Esta acción eliminará permanentemente el proyecto <strong>{project.name}</strong> y toda
            la información asociada (viajeros, propuestas, etapas y opciones de alojamiento). Esta
            acción no se puede deshacer.
          </p>
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
              Cancelar
            </button>
            <Form route="projects.destroy" routeParams={{ id: project.id }} onSuccess={onClose}>
              {({ processing }) => (
                <button type="submit" className="btn btn--danger btn--sm" disabled={processing}>
                  <Trash2 size={14} /> {processing ? 'Borrando…' : 'Borrar definitivamente'}
                </button>
              )}
            </Form>
          </div>
        </div>
      )}
    </Modal>
  )
}

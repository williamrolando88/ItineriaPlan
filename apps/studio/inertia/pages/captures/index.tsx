import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { Download, ExternalLink, Eye, Trash2 } from 'lucide-react'
import { formatDateTime, formatKb, PROVIDER_LABELS, STATUS_LABELS } from '~/lib/captures'

export type CaptureListItem = {
  id: string
  sourceUrl: string
  provider: string
  pageTitle: string | null
  htmlBytes: number
  status: string
  capturedAt: string
  createdAt: string
}

export default function CapturesIndex({ captures }: InertiaProps<{ captures: CaptureListItem[] }>) {
  return (
    <Page
      title="Capturas"
      description="Páginas capturadas desde la extensión Chrome listas para inspección."
    >
      <section className="panel">
        <div className="section__header">
          <h2 className="section__title">Últimas capturas ({captures.length})</h2>
        </div>
        <div className="section__body">
          {captures.length === 0 ? (
            <p className="field__hint">
              Todavía no hay capturas. Usa la extensión Chrome en una página de alojamiento para
              enviar la primera.
            </p>
          ) : (
            <div className="stack-sm">
              {captures.map((capture) => (
                <div key={capture.id} className="project-card">
                  <Link
                    route="captures.show"
                    routeParams={{ id: capture.id }}
                    className="project-card__link stack-sm"
                    style={{ gap: 6 }}
                  >
                    <div className="row-wrap">
                      <span className="badge">
                        {PROVIDER_LABELS[capture.provider] ?? capture.provider}
                      </span>
                      <span className={`badge ${capture.status === 'captured' ? 'badge--ok' : ''}`}>
                        {STATUS_LABELS[capture.status] ?? capture.status}
                      </span>
                      <strong>{capture.pageTitle || capture.sourceUrl}</strong>
                    </div>
                    <div className="row-wrap field__hint">
                      <span>{formatDateTime(capture.capturedAt)}</span>
                      <span>{formatKb(capture.htmlBytes)}</span>
                      <span
                        style={{
                          maxWidth: 460,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {capture.sourceUrl}
                      </span>
                    </div>
                  </Link>

                  <div className="project-card__actions row-wrap">
                    <Link
                      route="captures.show"
                      routeParams={{ id: capture.id }}
                      className="btn btn--secondary btn--sm"
                    >
                      <Eye size={14} /> Ver
                    </Link>
                    <a href={`/captures/${capture.id}/raw`} className="btn btn--secondary btn--sm">
                      <Download size={14} /> HTML
                    </a>
                    <a
                      href={capture.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--ghost btn--sm"
                      title="Abrir URL original"
                    >
                      <ExternalLink size={14} />
                    </a>
                    <Form route="captures.destroy" routeParams={{ id: capture.id }}>
                      <button type="submit" className="btn btn--danger btn--sm" title="Eliminar">
                        <Trash2 size={14} />
                      </button>
                    </Form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </Page>
  )
}

CapturesIndex.layout = [AppLayout]

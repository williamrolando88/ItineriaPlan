import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { ArrowLeft, Download, ExternalLink, Trash2 } from 'lucide-react'
import { formatDateTime, formatKb, PROVIDER_LABELS, STATUS_LABELS } from '~/lib/captures'

export type CaptureDetail = {
  id: string
  sourceUrl: string
  provider: string
  pageTitle: string | null
  htmlBytes: number
  status: string
  capturedAt: string
  processedAt: string | null
  createdAt: string
  rawHtmlPreview: string
  isPreviewTruncated: boolean
}

export default function CapturesShow({ capture }: InertiaProps<{ capture: CaptureDetail }>) {
  return (
    <Page
      title={capture.pageTitle || 'Detalle de captura'}
      description={capture.sourceUrl}
      actions={
        <div className="row-wrap">
          <Link route="captures.index" className="btn btn--secondary btn--sm">
            <ArrowLeft size={14} /> Volver
          </Link>
          <a href={`/captures/${capture.id}/raw`} className="btn btn--secondary btn--sm">
            <Download size={14} /> Descargar HTML
          </a>
          <Form route="captures.destroy" routeParams={{ id: capture.id }}>
            <button type="submit" className="btn btn--danger btn--sm">
              <Trash2 size={14} /> Eliminar
            </button>
          </Form>
        </div>
      }
    >
      <div className="stack-md">
        <section className="panel">
          <div className="section__header">
            <h2 className="section__title">Metadata</h2>
          </div>
          <div className="section__body">
            <div className="grid-2">
              <div className="field">
                <span className="field__label">Proveedor</span>
                <div>
                  <span className="badge">
                    {PROVIDER_LABELS[capture.provider] ?? capture.provider}
                  </span>
                </div>
              </div>
              <div className="field">
                <span className="field__label">Estado</span>
                <div>
                  <span className={`badge ${capture.status === 'captured' ? 'badge--ok' : ''}`}>
                    {STATUS_LABELS[capture.status] ?? capture.status}
                  </span>
                </div>
              </div>
              <div className="field">
                <span className="field__label">Fecha de captura</span>
                <span>{formatDateTime(capture.capturedAt)}</span>
              </div>
              <div className="field">
                <span className="field__label">Tamaño limpio</span>
                <span>{formatKb(capture.htmlBytes)}</span>
              </div>
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <span className="field__label">URL original</span>
                <a
                  href={capture.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="row-wrap"
                  style={{ gap: 6, wordBreak: 'break-all' }}
                >
                  {capture.sourceUrl} <ExternalLink size={14} />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="section__header">
            <h2 className="section__title">HTML capturado</h2>
          </div>
          <div className="section__body">
            <details>
              <summary style={{ cursor: 'pointer', fontWeight: 500 }}>
                Ver HTML limpio ({formatKb(capture.htmlBytes)})
              </summary>
              {capture.isPreviewTruncated && (
                <p className="field__hint" style={{ marginTop: 8 }}>
                  Vista previa truncada a los primeros 120,000 caracteres. Usa{' '}
                  <a href={`/captures/${capture.id}/raw`}>Descargar HTML</a> para obtener el archivo
                  completo.
                </p>
              )}
              <pre
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 'var(--r)',
                  border: '1px solid var(--line-2)',
                  background: 'var(--paper)',
                  fontFamily: 'var(--mono)',
                  fontSize: 12,
                  overflowX: 'auto',
                  maxHeight: 520,
                }}
              >
                {capture.rawHtmlPreview}
              </pre>
            </details>
          </div>
        </section>
      </div>
    </Page>
  )
}

CapturesShow.layout = [AppLayout]

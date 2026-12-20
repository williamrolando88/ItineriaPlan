import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { toast } from 'sonner'
import { CheckCircle2, Copy, Download, Film, Image as ImageIcon, Pencil } from 'lucide-react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import type { InertiaProps } from '~/types'

export type StudioSocialPost = {
  id: string
  mediaIds: string[]
  mediaType: 'image' | 'video'
  platform: 'ig' | 'fb'
  caption: string
  sceneJson: Record<string, any>
  renderedMediaPath: string | null
  renderedUrl: string | null
  status: 'draft' | 'ready' | 'published'
  scheduledFor: string | null
  externalPostId: string | null
  publishedAt: string | null
  createdAt: string | null
}

type StatusKey = 'draft' | 'ready' | 'published'

const STATUS_TABS: Array<{ key: StatusKey; label: string }> = [
  { key: 'draft', label: 'Borradores' },
  { key: 'ready', label: 'Listos' },
  { key: 'published', label: 'Publicados' },
]

function formatShortDate(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function copyCaption(caption: string) {
  try {
    await navigator.clipboard.writeText(caption)
    toast.success('Copy copiado al portapapeles.')
  } catch {
    toast.error('No se pudo copiar al portapapeles.')
  }
}

export default function SocialIndex({
  activeStatus,
  counts,
  posts,
}: InertiaProps<{
  activeStatus: StatusKey
  counts: Record<StatusKey, number>
  posts: StudioSocialPost[]
}>) {
  function switchTab(status: StatusKey) {
    router.get('/social', { status }, { preserveState: true, replace: true })
  }

  function markPublished(postId: string) {
    router.post(`/social/${postId}/mark-published`, {}, { preserveScroll: true })
  }

  return (
    <Page
      title="Publicaciones Sociales"
      description="Revisa borradores generados por n8n, ajusta plantillas y descarga piezas listas para Facebook Business Suite."
    >
      <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
        {STATUS_TABS.map((tab) => {
          const active = activeStatus === tab.key
          return (
            <Button
              key={tab.key}
              type="button"
              variant={active ? 'default' : 'secondary'}
              size="sm"
              onClick={() => switchTab(tab.key)}
            >
              {tab.label}
              <Badge variant="default" className="ml-2 bg-background/60">
                {counts[tab.key] ?? 0}
              </Badge>
            </Button>
          )
        })}
      </div>

      {posts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No hay publicaciones en esta pestaña todavía.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => {
            const isVideo = post.mediaType === 'video'
            return (
              <Card key={post.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="brand">
                        {post.platform === 'ig' ? 'Instagram' : 'Facebook'}
                      </Badge>
                      <Badge variant="default" className="gap-1">
                        {isVideo ? (
                          <Film className="size-3" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="size-3" aria-hidden="true" />
                        )}
                        {isVideo ? 'Reel MP4' : 'Post PNG'}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatShortDate(post.publishedAt ?? post.createdAt)}
                    </span>
                  </div>
                  <CardTitle className="mt-2 line-clamp-3 text-sm font-normal leading-relaxed text-foreground">
                    {post.caption || '(Sin copy aún)'}
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex flex-wrap items-center gap-2 pt-0">
                  <Button asChild size="sm" variant="outline">
                    <Link route="social.show" routeParams={{ id: post.id }}>
                      <Pencil className="size-3.5" aria-hidden="true" />
                      {post.status === 'published' ? 'Ver' : 'Editar'}
                    </Link>
                  </Button>

                  {post.renderedUrl ? (
                    <Button asChild size="sm" variant="secondary">
                      <a href={post.renderedUrl} download>
                        <Download className="size-3.5" aria-hidden="true" />
                        {isVideo ? 'Descargar MP4' : 'Descargar PNG'}
                      </a>
                    </Button>
                  ) : null}

                  {post.caption ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => void copyCaption(post.caption)}
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                      Copiar copy
                    </Button>
                  ) : null}

                  {post.status === 'ready' ? (
                    <Button type="button" size="sm" onClick={() => markPublished(post.id)}>
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Marcar como publicado
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </Page>
  )
}

SocialIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>

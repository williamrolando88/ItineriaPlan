import { useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { toast } from 'sonner'
import {
  CheckCircle2,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Pencil,
  RefreshCw,
} from 'lucide-react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { getCopy } from '~/i18n'
import type { InertiaProps } from '~/types'

export const PUBLICATION_STATUS = {
  DRAFT: 'draft',
  READY: 'ready',
  PUBLISHED: 'published',
} as const

export type PublicationStatusKey = (typeof PUBLICATION_STATUS)[keyof typeof PUBLICATION_STATUS]

export const PUBLICATION_STATUS_LIST: readonly PublicationStatusKey[] = [
  PUBLICATION_STATUS.DRAFT,
  PUBLICATION_STATUS.READY,
  PUBLICATION_STATUS.PUBLISHED,
]

export type TemplateCreator = 'human' | 'agent'
export type TemplateStatusKey = 'draft' | 'active' | 'archived'

export type StudioTemplateSummary = {
  id: string
  slug: string
  name: string
  description: string
  tags: string[]
  slots: string[]
  mediaType: 'image' | 'video'
  aspectRatio: string
  createdBy: TemplateCreator
  parentTemplateId: string | null
  status: TemplateStatusKey
  useCount: number
  lastUsedAt: string | null
  createdAt: string | null
}

export type StudioSocialPost = {
  id: string
  mediaIds: string[]
  mediaType: 'image' | 'video'
  platform: 'ig' | 'fb'
  caption: string
  sceneJson: Record<string, any>
  renderedMediaPath: string | null
  renderedUrl: string | null
  status: PublicationStatusKey
  scheduledFor: string | null
  externalPostId: string | null
  publishedAt: string | null
  createdAt: string | null
  template?: StudioTemplateSummary | null
}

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

export default function SocialIndex({
  activeStatus,
  counts,
  posts,
  canSyncImmich,
}: InertiaProps<{
  activeStatus: PublicationStatusKey
  counts: Record<PublicationStatusKey, number>
  posts: StudioSocialPost[]
  canSyncImmich: boolean
}>) {
  const copy = getCopy()
  const t = copy.social
  const [syncing, setSyncing] = useState(false)

  function switchTab(status: PublicationStatusKey) {
    router.get('/social', { status }, { preserveState: true, replace: true })
  }

  function markPublished(postId: string) {
    router.post(`/social/${postId}/mark-published`, {}, { preserveScroll: true })
  }

  function syncImmich() {
    setSyncing(true)
    router.post(
      '/social/sync-immich',
      {},
      { preserveScroll: true, onFinish: () => setSyncing(false) }
    )
  }

  async function copyCaption(caption: string) {
    try {
      await navigator.clipboard.writeText(caption)
      toast.success(t.captionCopied)
    } catch {
      toast.error(t.captionCopyError)
    }
  }

  return (
    <Page title={t.indexTitle} description={t.indexDescription}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap gap-2">
          {PUBLICATION_STATUS_LIST.map((statusKey) => {
            const active = activeStatus === statusKey
            return (
              <Button
                key={statusKey}
                type="button"
                variant={active ? 'default' : 'secondary'}
                size="sm"
                onClick={() => switchTab(statusKey)}
              >
                {t.tabs[statusKey] ?? statusKey}
                <Badge variant="default" className="ml-2 bg-background/60">
                  {counts[statusKey] ?? 0}
                </Badge>
              </Button>
            )
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canSyncImmich || syncing}
          title={canSyncImmich ? undefined : t.syncImmichNotConfigured}
          onClick={syncImmich}
        >
          <RefreshCw className={`size-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          {syncing ? t.syncingImmich : t.syncImmich}
        </Button>
      </div>

      {posts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {t.emptyTab}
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
                      <Badge variant="brand">{t.platforms[post.platform] ?? post.platform}</Badge>
                      <Badge variant="default" className="gap-1">
                        {isVideo ? (
                          <Film className="size-3" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="size-3" aria-hidden="true" />
                        )}
                        {t.mediaTypes[post.mediaType] ?? post.mediaType}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatShortDate(post.publishedAt ?? post.createdAt)}
                    </span>
                  </div>
                  <CardTitle className="mt-2 line-clamp-3 text-sm font-normal leading-relaxed text-foreground">
                    {post.caption || t.noCaption}
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex flex-wrap items-center gap-2 pt-0">
                  <Button asChild size="sm" variant="outline">
                    <Link route="social.show" routeParams={{ id: post.id }}>
                      <Pencil className="size-3.5" aria-hidden="true" />
                      {post.status === PUBLICATION_STATUS.PUBLISHED ? copy.common.view : t.edit}
                    </Link>
                  </Button>

                  {post.renderedUrl ? (
                    <Button asChild size="sm" variant="secondary">
                      <a href={post.renderedUrl} download>
                        <Download className="size-3.5" aria-hidden="true" />
                        {isVideo ? t.downloadMp4 : t.downloadPng}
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
                      {t.copyCaption}
                    </Button>
                  ) : null}

                  {post.status === PUBLICATION_STATUS.READY ? (
                    <Button type="button" size="sm" onClick={() => markPublished(post.id)}>
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      {t.markPublished}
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

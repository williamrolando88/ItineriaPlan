import { useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { Player, type PlayerRef } from '@remotion/player'
import { toast } from 'sonner'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  Save,
  Sparkles,
} from 'lucide-react'
import {
  SocialComposition,
  getCanvasDimensions,
  getTotalDurationInFrames,
  type SceneJson,
  type SocialElement,
} from '@itineriaplan/social-templates'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Select } from '~/components/ui/select'
import { getCopy } from '~/i18n'
import type { InertiaProps } from '~/types'
import { PUBLICATION_STATUS, type StudioSocialPost } from './index'

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value * 10) / 10))
}

function normalizeSceneJson(post: StudioSocialPost): SceneJson {
  const raw = post.sceneJson as Partial<SceneJson>
  return {
    schemaVersion: raw.schemaVersion === 2 ? 2 : 1,
    templateSlug: raw.templateSlug ?? (raw.schemaVersion === 2 ? undefined : 'custom'),
    mediaType: raw.mediaType ?? post.mediaType,
    aspectRatio: raw.aspectRatio ?? (post.mediaType === 'video' ? '9:16' : '4:5'),
    fps: raw.fps ?? 30,
    scenes: Array.isArray(raw.scenes) ? raw.scenes : [],
  }
}

function getListText(element: SocialElement | null | undefined): string {
  return element?.type === 'list' && Array.isArray(element.props.items)
    ? element.props.items.join('\n')
    : ''
}

function parseListItems(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function getSceneStartFrame(sceneJson: SceneJson, sceneIdx: number): number {
  const fps = Math.max(1, sceneJson.fps || 30)
  let frame = 0
  for (let i = 0; i < sceneIdx && i < sceneJson.scenes.length; i++) {
    frame += Math.max(1, Math.round((sceneJson.scenes[i].durationSec || 3) * fps))
  }
  return frame
}

export default function SocialShow({ post }: InertiaProps<{ post: StudioSocialPost }>) {
  const t = getCopy().social
  const [sceneJson, setSceneJson] = useState<SceneJson>(() => normalizeSceneJson(post))
  const [caption, setCaption] = useState(post.caption)
  const [platform, setPlatform] = useState<'ig' | 'fb'>(post.platform)
  const [activeSceneIdx, setActiveSceneIdx] = useState(0)
  const [selectedElementId, setSelectedElementId] = useState<string | null>(() => {
    const firstScene = normalizeSceneJson(post).scenes[0]
    const editable = firstScene?.elements.find((e) => e.type !== 'gradient')
    return editable?.id ?? null
  })
  const [listText, setListText] = useState<string>(() => {
    const firstScene = sceneJson.scenes[0]
    const editable = firstScene?.elements.find((e) => e.type !== 'gradient')
    return getListText(editable)
  })
  const [busy, setBusy] = useState(false)

  const playerRef = useRef<PlayerRef | null>(null)

  const { width, height } = getCanvasDimensions(sceneJson.aspectRatio)
  const durationInFrames = getTotalDurationInFrames(sceneJson)
  const activeScene = sceneJson.scenes[activeSceneIdx]
  const editableElements = activeScene?.elements.filter((e) => e.type !== 'gradient') ?? []
  const selectedElement = editableElements.find((e) => e.id === selectedElementId) ?? null

  function selectScene(idx: number) {
    setActiveSceneIdx(idx)
    const scene = sceneJson.scenes[idx]
    const first = scene?.elements.find((e) => e.type !== 'gradient')
    setSelectedElementId(first?.id ?? null)
    setListText(getListText(first))
    if (sceneJson.mediaType === 'video') {
      playerRef.current?.seekTo(getSceneStartFrame(sceneJson, idx))
    }
  }

  function updateElement(elementId: string, updater: (el: SocialElement) => SocialElement) {
    setSceneJson((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== activeSceneIdx
          ? scene
          : {
              ...scene,
              elements: scene.elements.map((el) => (el.id === elementId ? updater(el) : el)),
            }
      ),
    }))
  }

  function flushListText(base: SceneJson): SceneJson {
    const target = base.scenes[activeSceneIdx]?.elements.find((el) => el.id === selectedElementId)
    if (!target || target.type !== 'list') return base
    return {
      ...base,
      scenes: base.scenes.map((scene, idx) =>
        idx !== activeSceneIdx
          ? scene
          : {
              ...scene,
              elements: scene.elements.map((el) =>
                el.id === target.id
                  ? { ...el, props: { ...el.props, items: parseListItems(listText) } }
                  : el
              ),
            }
      ),
    }
  }

  function moveElementOrder(elementId: string, direction: -1 | 1) {
    setSceneJson((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) => {
        if (idx !== activeSceneIdx) return scene
        const hasExplicitZIndex = scene.elements.some((el) => el.style?.zIndex !== undefined)
        if (!hasExplicitZIndex) {
          const list = [...scene.elements]
          const currentIdx = list.findIndex((el) => el.id === elementId)
          const targetIdx = currentIdx + direction
          if (currentIdx < 0 || targetIdx < 0 || targetIdx >= list.length) return scene
          const [moved] = list.splice(currentIdx, 1)
          list.splice(targetIdx, 0, moved)
          return { ...scene, elements: list }
        }
        const list = [...scene.elements].sort(
          (a, b) => (a.style?.zIndex ?? 0) - (b.style?.zIndex ?? 0)
        )
        const currentIdx = list.findIndex((el) => el.id === elementId)
        const targetIdx = currentIdx + direction
        if (currentIdx < 0 || targetIdx < 0 || targetIdx >= list.length) return scene
        const [moved] = list.splice(currentIdx, 1)
        list.splice(targetIdx, 0, moved)
        const reindexed = list.map((el, i) => ({
          ...el,
          style: { ...el.style, zIndex: i + 1 },
        }))
        return { ...scene, elements: reindexed }
      }),
    }))
  }

  function updateObjectPosition(objectPosition: string) {
    setSceneJson((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx !== activeSceneIdx
          ? scene
          : { ...scene, background: { ...scene.background, objectPosition } }
      ),
    }))
  }

  function saveDraft() {
    const flushed = flushListText(sceneJson)
    setSceneJson(flushed)
    setBusy(true)
    router.patch(
      `/social/${post.id}`,
      { caption, platform, sceneJson: JSON.parse(JSON.stringify(flushed)) },
      { preserveScroll: true, onFinish: () => setBusy(false) }
    )
  }

  function renderAndApprove() {
    const flushed = flushListText(sceneJson)
    setSceneJson(flushed)
    setBusy(true)
    router.post(
      `/social/${post.id}/render-approve`,
      { caption, platform, sceneJson: JSON.parse(JSON.stringify(flushed)) },
      { preserveScroll: true, onFinish: () => setBusy(false) }
    )
  }

  function markPublished() {
    setBusy(true)
    router.post(
      `/social/${post.id}/mark-published`,
      {},
      { preserveScroll: true, onFinish: () => setBusy(false) }
    )
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption)
      toast.success(t.captionCopied)
    } catch {
      toast.error(t.captionCopyError)
    }
  }

  return (
    <Page title={t.editorTitle} description={t.editorDescription}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link route="social.index" qs={{ status: post.status }}>
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {t.backToList}
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">{t.tabs[post.status] ?? post.status}</Badge>
          <Badge variant="default">{sceneJson.aspectRatio}</Badge>
          <Badge variant="default">{`v${sceneJson.schemaVersion}`}</Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(300px,420px)_1fr]">
        {/* Left: Clean Remotion Player (no overlay blocking playback controls) */}
        <Card>
          <CardContent className="p-4">
            <div
              className="mx-auto w-full overflow-hidden rounded-lg border border-border bg-black"
              style={{ aspectRatio: `${width} / ${height}` }}
            >
              <Player
                ref={playerRef}
                component={SocialComposition}
                inputProps={{ sceneJson }}
                durationInFrames={durationInFrames}
                fps={sceneJson.fps || 30}
                compositionWidth={width}
                compositionHeight={height}
                controls={sceneJson.mediaType === 'video'}
                loop={sceneJson.mediaType === 'video'}
                style={{ width: '100%', height: '100%' }}
              />
            </div>

            {sceneJson.scenes.length > 1 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {sceneJson.scenes.map((scene, idx) => (
                  <Button
                    key={scene.id}
                    type="button"
                    size="sm"
                    variant={idx === activeSceneIdx ? 'default' : 'secondary'}
                    onClick={() => selectScene(idx)}
                  >
                    {t.sceneLabel(idx + 1)}
                  </Button>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Right: Separate Editor Controls, Copy & Manual Business Suite Handoff */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t.copyAndPlatformTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="platform">{t.platformLabel}</Label>
                  <Select
                    id="platform"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as 'ig' | 'fb')}
                  >
                    <option value="ig">{t.platforms.ig}</option>
                    <option value="fb">{t.platforms.fb}</option>
                  </Select>
                </div>

                {activeScene ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="object-position">{t.objectPositionLabel}</Label>
                    <Select
                      id="object-position"
                      value={activeScene.background.objectPosition ?? '50% 50%'}
                      onChange={(e) => updateObjectPosition(e.target.value)}
                    >
                      <option value="50% 50%">{t.objectPositions.center}</option>
                      <option value="50% 20%">{t.objectPositions.top}</option>
                      <option value="50% 80%">{t.objectPositions.bottom}</option>
                      <option value="20% 50%">{t.objectPositions.left}</option>
                      <option value="80% 50%">{t.objectPositions.right}</option>
                    </Select>
                  </div>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="caption">{t.captionLabel}</Label>
                <textarea
                  id="caption"
                  rows={5}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </CardContent>
          </Card>

          {editableElements.length > 0 ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t.elementsTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {editableElements.map((el) => (
                    <Button
                      key={el.id}
                      type="button"
                      size="sm"
                      variant={el.id === selectedElementId ? 'default' : 'secondary'}
                      onClick={() => {
                        setSelectedElementId(el.id)
                        setListText(getListText(el))
                      }}
                    >
                      {el.id}
                    </Button>
                  ))}
                </div>

                {selectedElement ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="default">{selectedElement.type}</Badge>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => moveElementOrder(selectedElement.id, -1)}
                          title={t.moveLayerDown}
                        >
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                          {t.moveLayerDown}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => moveElementOrder(selectedElement.id, 1)}
                          title={t.moveLayerUp}
                        >
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                          {t.moveLayerUp}
                        </Button>
                      </div>
                    </div>

                    {selectedElement.type === 'text' || selectedElement.type === 'badge' ? (
                      <div className="space-y-1.5">
                        <Label htmlFor={`el-${selectedElement.id}-text`}>{t.textLabel}</Label>
                        <Input
                          id={`el-${selectedElement.id}-text`}
                          value={
                            typeof selectedElement.props.text === 'string'
                              ? selectedElement.props.text
                              : ''
                          }
                          onChange={(e) =>
                            updateElement(selectedElement.id, (el) => ({
                              ...el,
                              props: { ...el.props, text: e.target.value },
                            }))
                          }
                        />
                      </div>
                    ) : null}

                    {selectedElement.type === 'list' ? (
                      <div className="space-y-2">
                        <Label htmlFor={`el-${selectedElement.id}-items`}>{t.listItemsLabel}</Label>
                        <textarea
                          id={`el-${selectedElement.id}-items`}
                          rows={4}
                          value={listText}
                          onChange={(e) => setListText(e.target.value)}
                          onBlur={() => setSceneJson((prev) => flushListText(prev))}
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        <label className="flex items-center gap-2 text-xs text-muted-foreground">
                          <input
                            type="checkbox"
                            checked={selectedElement.props.ordered === true}
                            onChange={(e) =>
                              updateElement(selectedElement.id, (el) => ({
                                ...el,
                                props: { ...el.props, ordered: e.target.checked },
                              }))
                            }
                          />
                          {t.listOrderedLabel}
                        </label>
                      </div>
                    ) : null}

                    <div className="grid grid-cols-4 gap-2">
                      {(['x', 'y', 'w', 'h'] as const).map((axis) => {
                        const min = axis === 'w' || axis === 'h' ? 1 : 0
                        return (
                          <div key={axis} className="space-y-1">
                            <Label
                              htmlFor={`box-${selectedElement.id}-${axis}`}
                              className="uppercase"
                            >
                              {axis} (%)
                            </Label>
                            <Input
                              id={`box-${selectedElement.id}-${axis}`}
                              type="number"
                              step="0.5"
                              min={min}
                              max={100}
                              value={selectedElement.box[axis]}
                              onChange={(e) => {
                                const num = Number(e.target.value)
                                if (!Number.isFinite(num)) return
                                updateElement(selectedElement.id, (el) => ({
                                  ...el,
                                  box: { ...el.box, [axis]: clamp(num, min, 100) },
                                }))
                              }}
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t.actionsTitle}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={busy} onClick={saveDraft}>
                <Save className="size-4" aria-hidden="true" />
                {t.saveDraft}
              </Button>

              <Button type="button" disabled={busy} onClick={renderAndApprove}>
                <Sparkles className="size-4" aria-hidden="true" />
                {t.renderAndApprove}
              </Button>

              {post.renderedUrl ? (
                <Button asChild variant="secondary">
                  <a href={post.renderedUrl} download>
                    <Download className="size-4" aria-hidden="true" />
                    {post.mediaType === 'video' ? t.downloadMp4 : t.downloadPng}
                  </a>
                </Button>
              ) : null}

              <Button type="button" variant="secondary" onClick={() => void copyCaption()}>
                <Copy className="size-4" aria-hidden="true" />
                {t.copyCaption}
              </Button>

              {post.status !== PUBLICATION_STATUS.PUBLISHED ? (
                <Button type="button" variant="outline" disabled={busy} onClick={markPublished}>
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  {t.markPublished}
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </Page>
  )
}

SocialShow.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>

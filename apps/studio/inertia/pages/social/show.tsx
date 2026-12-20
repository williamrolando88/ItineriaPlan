import { useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { Player } from '@remotion/player'
import { toast } from 'sonner'
import { ArrowLeft, CheckCircle2, Copy, Download, Move, Save, Sparkles } from 'lucide-react'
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
import type { InertiaProps } from '~/types'
import type { StudioSocialPost } from './index'

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value * 10) / 10))
}

function normalizeSceneJson(post: StudioSocialPost): SceneJson {
  const raw = post.sceneJson as Partial<SceneJson>
  return {
    schemaVersion: 1,
    templateSlug: raw.templateSlug ?? 'custom',
    mediaType: raw.mediaType ?? post.mediaType,
    aspectRatio: raw.aspectRatio ?? (post.mediaType === 'video' ? '9:16' : '4:5'),
    fps: raw.fps ?? 30,
    scenes: Array.isArray(raw.scenes) ? raw.scenes : [],
  }
}

type DragState = {
  elementId: string
  mode: 'move' | 'resize'
  startX: number
  startY: number
  originBox: SocialElement['box']
}

export default function SocialShow({ post }: InertiaProps<{ post: StudioSocialPost }>) {
  const [sceneJson, setSceneJson] = useState<SceneJson>(() => normalizeSceneJson(post))
  const [caption, setCaption] = useState(post.caption)
  const [platform, setPlatform] = useState<'ig' | 'fb'>(post.platform)
  const [activeSceneIdx, setActiveSceneIdx] = useState(0)
  const [selectedElementId, setSelectedElementId] = useState<string | null>(() => {
    const firstScene = normalizeSceneJson(post).scenes[0]
    const editable = firstScene?.elements.find((e) => e.type !== 'gradient')
    return editable?.id ?? null
  })
  const [editOverlay, setEditOverlay] = useState(true)
  const [busy, setBusy] = useState(false)

  const overlayRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<DragState | null>(null)

  const { width, height } = getCanvasDimensions(sceneJson.aspectRatio)
  const durationInFrames = getTotalDurationInFrames(sceneJson)
  const activeScene = sceneJson.scenes[activeSceneIdx]
  const selectedElement = activeScene?.elements.find((e) => e.id === selectedElementId) ?? null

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

  function onPointerDown(e: React.PointerEvent, el: SocialElement, mode: 'move' | 'resize') {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setSelectedElementId(el.id)
    dragRef.current = {
      elementId: el.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      originBox: { ...el.box },
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current
    const container = overlayRef.current
    if (!drag || !container) return

    const rect = container.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const dxPct = ((e.clientX - drag.startX) / rect.width) * 100
    const dyPct = ((e.clientY - drag.startY) / rect.height) * 100

    updateElement(drag.elementId, (el) => {
      if (drag.mode === 'move') {
        return {
          ...el,
          box: {
            ...el.box,
            x: clamp(drag.originBox.x + dxPct, 0, Math.max(0, 100 - el.box.w)),
            y: clamp(drag.originBox.y + dyPct, 0, Math.max(0, 100 - el.box.h)),
          },
        }
      }
      return {
        ...el,
        box: {
          ...el.box,
          w: clamp(drag.originBox.w + dxPct, 8, 100 - el.box.x),
          h: clamp(drag.originBox.h + dyPct, 4, 100 - el.box.y),
        },
      }
    })
  }

  function onPointerUp() {
    dragRef.current = null
  }

  function saveDraft() {
    setBusy(true)
    router.patch(
      `/social/${post.id}`,
      { caption, platform, sceneJson: JSON.parse(JSON.stringify(sceneJson)) },
      { preserveScroll: true, onFinish: () => setBusy(false) }
    )
  }

  function renderAndApprove() {
    setBusy(true)
    router.post(
      `/social/${post.id}/render-approve`,
      { caption, platform, sceneJson: JSON.parse(JSON.stringify(sceneJson)) },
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
      toast.success('Copy copiado al portapapeles.')
    } catch {
      toast.error('No se pudo copiar al portapapeles.')
    }
  }

  return (
    <Page
      title="Editor de Publicación"
      description="Arrastra o redimensiona bloques sobre la vista previa y aprueba para renderizar el archivo final."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link route="social.index" qs={{ status: post.status }}>
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Volver a lista
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">{post.status.toUpperCase()}</Badge>
          <Badge variant="default">{sceneJson.aspectRatio}</Badge>
          <Button
            type="button"
            variant={editOverlay ? 'default' : 'outline'}
            size="sm"
            onClick={() => setEditOverlay((v) => !v)}
          >
            <Move className="size-3.5" aria-hidden="true" />
            {editOverlay ? 'Overlay activo' : 'Editar posiciones'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(300px,420px)_1fr]">
        {/* Left: Remotion Player + Interactive Drag/Resize Overlay */}
        <Card>
          <CardContent className="p-4">
            <div
              className="relative mx-auto w-full overflow-hidden rounded-lg border border-border bg-black"
              style={{ aspectRatio: `${width} / ${height}` }}
            >
              <Player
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

              {editOverlay && activeScene ? (
                <div
                  ref={overlayRef}
                  className="absolute inset-0 z-10 select-none"
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                >
                  {activeScene.elements
                    .filter((el) => el.type !== 'gradient')
                    .map((el) => {
                      const selected = el.id === selectedElementId
                      return (
                        <div
                          key={el.id}
                          onPointerDown={(e) => onPointerDown(e, el, 'move')}
                          className={`absolute cursor-move rounded border-2 transition-colors ${
                            selected
                              ? 'border-emerald-400 bg-emerald-400/10'
                              : 'border-white/40 hover:border-white/80'
                          }`}
                          style={{
                            left: `${el.box.x}%`,
                            top: `${el.box.y}%`,
                            width: `${el.box.w}%`,
                            height: `${el.box.h}%`,
                          }}
                        >
                          <span className="pointer-events-none absolute -top-5 left-0 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white">
                            {el.id}
                          </span>
                          {selected ? (
                            <div
                              onPointerDown={(e) => onPointerDown(e, el, 'resize')}
                              className="absolute -bottom-1.5 -right-1.5 size-3.5 cursor-nwse-resize rounded-sm border border-white bg-emerald-500"
                              title="Redimensionar"
                            />
                          ) : null}
                        </div>
                      )
                    })}
                </div>
              ) : null}
            </div>

            {sceneJson.scenes.length > 1 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {sceneJson.scenes.map((scene, idx) => (
                  <Button
                    key={scene.id}
                    type="button"
                    size="sm"
                    variant={idx === activeSceneIdx ? 'default' : 'secondary'}
                    onClick={() => {
                      setActiveSceneIdx(idx)
                      const first = scene.elements.find((e) => e.type !== 'gradient')
                      setSelectedElementId(first?.id ?? null)
                    }}
                  >
                    Escena {idx + 1}
                  </Button>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Right: Controls, Copy & Manual Business Suite Handoff */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Copy y Plataforma</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="platform">Plataforma</Label>
                  <Select
                    id="platform"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as 'ig' | 'fb')}
                  >
                    <option value="ig">Instagram</option>
                    <option value="fb">Facebook</option>
                  </Select>
                </div>

                {activeScene ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="object-position">Encuadre de foto</Label>
                    <Select
                      id="object-position"
                      value={activeScene.background.objectPosition ?? '50% 50%'}
                      onChange={(e) => updateObjectPosition(e.target.value)}
                    >
                      <option value="50% 50%">Centro (50% 50%)</option>
                      <option value="50% 20%">Superior (50% 20%)</option>
                      <option value="50% 80%">Inferior (50% 80%)</option>
                      <option value="20% 50%">Izquierda (20% 50%)</option>
                      <option value="80% 50%">Derecha (80% 50%)</option>
                    </Select>
                  </div>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="caption">Copy de la publicación</Label>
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

          {selectedElement ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Bloque seleccionado: <code className="text-xs">{selectedElement.id}</code>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {selectedElement.type === 'text' || selectedElement.type === 'badge' ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="el-text">Texto</Label>
                    <Input
                      id="el-text"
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

                <div className="grid grid-cols-4 gap-2">
                  {(['x', 'y', 'w', 'h'] as const).map((axis) => (
                    <div key={axis} className="space-y-1">
                      <Label htmlFor={`box-${axis}`} className="uppercase">
                        {axis} (%)
                      </Label>
                      <Input
                        id={`box-${axis}`}
                        type="number"
                        step="0.5"
                        value={selectedElement.box[axis]}
                        onChange={(e) => {
                          const num = Number(e.target.value)
                          if (!Number.isFinite(num)) return
                          updateElement(selectedElement.id, (el) => ({
                            ...el,
                            box: { ...el.box, [axis]: clamp(num, 0, 100) },
                          }))
                        }}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Acciones y Entrega (Business Suite)</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={busy} onClick={saveDraft}>
                <Save className="size-4" aria-hidden="true" />
                Guardar borrador
              </Button>

              <Button type="button" disabled={busy} onClick={renderAndApprove}>
                <Sparkles className="size-4" aria-hidden="true" />
                Renderizar y Aprobar
              </Button>

              {post.renderedUrl ? (
                <Button asChild variant="secondary">
                  <a href={post.renderedUrl} download>
                    <Download className="size-4" aria-hidden="true" />
                    {post.mediaType === 'video' ? 'Descargar MP4' : 'Descargar PNG'}
                  </a>
                </Button>
              ) : null}

              <Button type="button" variant="secondary" onClick={() => void copyCaption()}>
                <Copy className="size-4" aria-hidden="true" />
                Copiar copy
              </Button>

              {post.status !== 'published' ? (
                <Button type="button" variant="outline" disabled={busy} onClick={markPublished}>
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Marcar como publicado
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

import type { CSSProperties } from 'react'
import { AbsoluteFill, Img, Series, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import type { SceneJson, SocialElement, SocialScene } from './types'

export interface SocialCompositionProps {
  sceneJson: SceneJson
  /**
   * Optional origin used by headless renderer to rewrite /api/internal/immich/*
   * URLs to its local authenticated proxy. When omitted, relative Immich paths
   * are rewritten to /social/immich/<assetId>/preview for browser sessions.
   */
  rendererLocalOrigin?: string
}

const COLOR_TOKENS: Record<string, string> = {
  'surface-light': '#f4f1de',
  'surface-muted': '#d7d4c3',
  'ink-dark': '#2c2f33',
  'brand-primary': '#306349',
  'brand-accent': '#58816e',
  'brand-card': '#fbf9ee',
}

const FONT_SIZES: Record<string, number> = {
  sm: 32,
  md: 40,
  lg: 54,
  xl: 68,
}

const INTERNAL_IMMICH_RE =
  /^\/api\/internal\/immich\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(original|thumbnail)$/i

function resolveAssetUrl(url: string, rendererLocalOrigin?: string): string {
  const match = INTERNAL_IMMICH_RE.exec(url)
  if (!match) {
    return url
  }
  if (rendererLocalOrigin) {
    return `${rendererLocalOrigin}/_proxy/immich/${match[1]}/${match[2]}`
  }
  return `/social/immich/${match[1]}/preview`
}

function boxStyle(element: SocialElement): CSSProperties {
  const { x, y, w, h, anchor } = element.box
  const transform =
    anchor === 'center'
      ? 'translate(-50%, -50%)'
      : anchor === 'bottom-left'
        ? 'translate(0, -100%)'
        : undefined
  return {
    position: 'absolute',
    left: `${x}%`,
    top: `${y}%`,
    width: `${w}%`,
    height: `${h}%`,
    transform,
    boxSizing: 'border-box',
  }
}

function ElementNode({
  element,
  rendererLocalOrigin,
}: {
  element: SocialElement
  rendererLocalOrigin?: string
}) {
  const style = boxStyle(element)
  const props = element.props ?? {}

  if (element.type === 'gradient') {
    const from = typeof props.from === 'string' ? props.from : 'rgba(18,23,20,0)'
    const to = typeof props.to === 'string' ? props.to : 'rgba(18,23,20,0.85)'
    const direction = typeof props.direction === 'string' ? props.direction : 'to bottom'
    return (
      <div
        style={{
          ...style,
          background: `linear-gradient(${direction}, ${from}, ${to})`,
          pointerEvents: 'none',
        }}
      />
    )
  }

  if (element.type === 'badge') {
    const text = typeof props.text === 'string' ? props.text : 'ItineriaPlan'
    const variant = typeof props.variant === 'string' ? props.variant : 'primary'
    const isLight = variant === 'light'
    return (
      <div
        style={{
          ...style,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 999,
          backgroundColor: isLight ? '#f4f1de' : '#306349',
          color: isLight ? '#2c2f33' : '#f4f1de',
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: '0.02em',
          padding: '0 24px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.22)',
        }}
      >
        {text}
      </div>
    )
  }

  if (element.type === 'logo') {
    return (
      <div
        style={{
          ...style,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          color: '#f4f1de',
          fontFamily: "ui-serif, Georgia, 'Times New Roman', serif",
          fontSize: 34,
          fontWeight: 700,
        }}
      >
        <span
          style={{
            width: 18,
            height: 18,
            borderRadius: 999,
            backgroundColor: '#306349',
            border: '3px solid #f4f1de',
            display: 'inline-block',
          }}
        />
        <span>ItineriaPlan</span>
      </div>
    )
  }

  if (element.type === 'image') {
    const rawUrl = typeof props.imageUrl === 'string' ? props.imageUrl : ''
    if (!rawUrl) return null
    const radius = typeof props.borderRadius === 'number' ? props.borderRadius : 16
    return (
      <div style={{ ...style, overflow: 'hidden', borderRadius: radius }}>
        <Img
          src={resolveAssetUrl(rawUrl, rendererLocalOrigin)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    )
  }

  // Default: text
  const text = typeof props.text === 'string' ? props.text : ''
  const sizeKey = typeof props.size === 'string' ? props.size : 'lg'
  const align =
    props.align === 'center' || props.align === 'right' || props.align === 'left'
      ? props.align
      : 'left'
  const colorToken = typeof props.colorToken === 'string' ? props.colorToken : 'surface-light'
  const color = COLOR_TOKENS[colorToken] ?? colorToken

  return (
    <div
      style={{
        ...style,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent:
          align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        textAlign: align,
        color,
        fontFamily:
          sizeKey === 'xl'
            ? "ui-serif, Georgia, Cambria, 'Times New Roman', serif"
            : "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontSize: FONT_SIZES[sizeKey] ?? 52,
        fontWeight: sizeKey === 'md' || sizeKey === 'sm' ? 500 : 700,
        lineHeight: 1.15,
        textShadow: '0 4px 18px rgba(0, 0, 0, 0.35)',
        overflow: 'hidden',
      }}
    >
      {text}
    </div>
  )
}

function SceneView({
  scene,
  animated,
  rendererLocalOrigin,
}: {
  scene: SocialScene
  animated: boolean
  rendererLocalOrigin?: string
}) {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()

  const scale = animated
    ? interpolate(frame, [0, Math.max(1, durationInFrames)], [1, 1.06], {
        extrapolateRight: 'clamp',
      })
    : 1

  const textOpacity = animated
    ? interpolate(frame, [0, 12], [0, 1], { extrapolateRight: 'clamp' })
    : 1

  const bgColor = scene.background.color ?? '#121714'
  const rawBgUrl = scene.background.type === 'media' ? scene.background.imageUrl : undefined

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor, overflow: 'hidden' }}>
      {rawBgUrl ? (
        <Img
          src={resolveAssetUrl(rawBgUrl, rendererLocalOrigin)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: scene.background.objectPosition ?? '50% 50%',
            transform: `scale(${scale})`,
          }}
        />
      ) : null}

      <AbsoluteFill style={{ opacity: textOpacity }}>
        {scene.elements.map((el) => (
          <ElementNode
            key={el.id}
            element={el}
            rendererLocalOrigin={rendererLocalOrigin}
          />
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

export function SocialComposition({ sceneJson, rendererLocalOrigin }: SocialCompositionProps) {
  const fps = Math.max(1, sceneJson.fps || 30)
  const animated = sceneJson.mediaType === 'video'

  if (!sceneJson.scenes || sceneJson.scenes.length === 0) {
    return <AbsoluteFill style={{ backgroundColor: '#121714' }} />
  }

  if (!animated) {
    return (
      <SceneView
        scene={sceneJson.scenes[0]}
        animated={false}
        rendererLocalOrigin={rendererLocalOrigin}
      />
    )
  }

  return (
    <Series>
      {sceneJson.scenes.map((scene) => {
        const frames = Math.max(1, Math.round((scene.durationSec || 3) * fps))
        return (
          <Series.Sequence key={scene.id} durationInFrames={frames}>
            <SceneView
              scene={scene}
              animated
              rendererLocalOrigin={rendererLocalOrigin}
            />
          </Series.Sequence>
        )
      })}
    </Series>
  )
}

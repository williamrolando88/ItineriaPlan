import type { CSSProperties } from 'react'
import { AbsoluteFill, Img, Series, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import {
  BRAND_COLOR_TOKENS,
  resolveBrandColor,
  resolveBrowserImageUrl,
  resolveRendererImageUrl,
  type AnimationPreset,
  type SceneJson,
  type SocialElement,
  type SocialScene,
} from './types'

export interface SocialCompositionProps {
  sceneJson: SceneJson
  /**
   * Optional origin used by headless renderer to rewrite /api/internal/immich/*
   * URLs to its local authenticated proxy. When omitted, relative Immich paths
   * are rewritten to /social/immich/<assetId>/preview for browser sessions.
   */
  rendererLocalOrigin?: string
}

const FONT_SIZES: Record<string, number> = {
  sm: 32,
  md: 40,
  lg: 54,
  xl: 68,
}

function resolveAssetUrl(url: string, rendererLocalOrigin?: string): string {
  return rendererLocalOrigin
    ? resolveRendererImageUrl(url, rendererLocalOrigin)
    : resolveBrowserImageUrl(url)
}

function hexToRgba(hex: string, alpha: number): string {
  if (hex === 'transparent') return 'rgba(0, 0, 0, 0)'
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function computeAnimationStyle(
  preset: AnimationPreset | undefined,
  frame: number,
  enterFrame: number,
  durationFrames: number,
  sceneDurationFrames: number,
  animated: boolean
): { opacity: number; transform?: string } {
  if (!animated || !preset || preset === 'none') {
    return { opacity: 1 }
  }

  const endFrame = enterFrame + Math.max(1, durationFrames)

  if (preset === 'fade-in') {
    const opacity = interpolate(frame, [enterFrame, endFrame], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    return { opacity }
  }

  if (preset === 'slide-up') {
    const opacity = interpolate(frame, [enterFrame, endFrame], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    const translateY = interpolate(frame, [enterFrame, endFrame], [36, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    return { opacity, transform: `translateY(${translateY}px)` }
  }

  if (preset === 'scale-in') {
    const opacity = interpolate(frame, [enterFrame, endFrame], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    const scale = interpolate(frame, [enterFrame, endFrame], [0.92, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    return { opacity, transform: `scale(${scale})` }
  }

  // ken-burns
  const scale = interpolate(frame, [0, Math.max(1, sceneDurationFrames)], [1, 1.06], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  return { opacity: 1, transform: `scale(${scale})` }
}

function boxStyle(
  element: SocialElement,
  animTransform: string | undefined,
  animOpacity: number
): CSSProperties {
  const { x, y, w, h, anchor } = element.box
  const anchorTransform =
    anchor === 'center'
      ? 'translate(-50%, -50%)'
      : anchor === 'bottom-left'
        ? 'translate(0, -100%)'
        : ''
  const combinedTransform = [anchorTransform, animTransform].filter(Boolean).join(' ') || undefined
  const baseOpacity = element.style?.opacity ?? 1

  return {
    position: 'absolute',
    left: `${x}%`,
    top: `${y}%`,
    width: `${w}%`,
    height: `${h}%`,
    transform: combinedTransform,
    boxSizing: 'border-box',
    zIndex: element.style?.zIndex,
    padding: element.style?.padding,
    borderRadius: element.style?.borderRadius,
    opacity: baseOpacity * animOpacity,
  }
}

function ElementNode({
  element,
  isV1,
  animated,
  frame,
  sceneDurationFrames,
  rendererLocalOrigin,
}: {
  element: SocialElement
  isV1: boolean
  animated: boolean
  frame: number
  sceneDurationFrames: number
  rendererLocalOrigin?: string
}) {
  const anim = computeAnimationStyle(
    element.animation?.preset,
    frame,
    element.animation?.enterFrame ?? 0,
    element.animation?.durationFrames ?? 14,
    sceneDurationFrames,
    animated
  )
  const style = boxStyle(element, anim.transform, anim.opacity)
  const props = element.props ?? {}

  if (element.type === 'gradient') {
    const direction = typeof props.direction === 'string' ? props.direction : 'to bottom'
    let from: string
    let to: string
    if (isV1 && (typeof props.from === 'string' || typeof props.to === 'string')) {
      from = typeof props.from === 'string' ? props.from : 'rgba(18,23,20,0)'
      to = typeof props.to === 'string' ? props.to : 'rgba(18,23,20,0.85)'
    } else {
      const fromHex = resolveBrandColor(props.fromToken, 'surface-dark', false)
      const toHex = resolveBrandColor(props.toToken, 'surface-dark', false)
      const fromAlpha = typeof props.fromOpacity === 'number' ? props.fromOpacity : 0
      const toAlpha = typeof props.toOpacity === 'number' ? props.toOpacity : 0.85
      from = hexToRgba(fromHex, fromAlpha)
      to = hexToRgba(toHex, toAlpha)
    }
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

  if (element.type === 'card' || element.type === 'shape') {
    const bgColor = resolveBrandColor(props.backgroundToken, 'brand-card', isV1)
    const borderColor = props.borderColorToken
      ? resolveBrandColor(props.borderColorToken, 'brand-border', isV1)
      : undefined
    const borderRadius =
      element.style?.borderRadius ??
      (typeof props.borderRadius === 'number' ? props.borderRadius : element.type === 'card' ? 24 : 0)
    const shadow = props.shadow === true
    return (
      <div
        style={{
          ...style,
          backgroundColor: bgColor,
          borderRadius,
          border: borderColor ? `2px solid ${borderColor}` : undefined,
          boxShadow: shadow ? '0 16px 40px rgba(0, 0, 0, 0.28)' : undefined,
        }}
      />
    )
  }

  if (element.type === 'divider') {
    const color = resolveBrandColor(props.colorToken, 'brand-accent', isV1)
    const thickness = typeof props.thickness === 'number' ? props.thickness : 4
    return (
      <div
        style={{
          ...style,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            height: thickness,
            borderRadius: 999,
            backgroundColor: color,
          }}
        />
      </div>
    )
  }

  if (element.type === 'list') {
    const items = Array.isArray(props.items)
      ? props.items.filter((item): item is string => typeof item === 'string')
      : []
    const ordered = props.ordered === true
    const sizeKey = typeof props.size === 'string' ? props.size : 'md'
    const fontSize = FONT_SIZES[sizeKey] ?? 38
    const color = resolveBrandColor(props.colorToken, 'surface-light', isV1)
    const markerColor = resolveBrandColor(props.markerColorToken, 'brand-primary', isV1)
    const gap = typeof props.gap === 'number' ? props.gap : 16

    return (
      <div
        style={{
          ...style,
          display: 'flex',
          flexDirection: 'column',
          gap,
          color,
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          fontSize,
          fontWeight: 600,
          lineHeight: 1.25,
        }}
      >
        {items.map((item, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            <span
              style={{
                flexShrink: 0,
                minWidth: ordered ? 42 : 14,
                height: ordered ? 42 : 14,
                marginTop: ordered ? 2 : Math.round(fontSize * 0.42),
                borderRadius: 999,
                backgroundColor: markerColor,
                color: BRAND_COLOR_TOKENS['surface-light'],
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: ordered ? Math.max(22, fontSize - 12) : undefined,
                fontWeight: 700,
              }}
            >
              {ordered ? idx + 1 : null}
            </span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    )
  }

  if (element.type === 'badge') {
    const text = typeof props.text === 'string' ? props.text : 'ItineriaPlan'
    const variant = typeof props.variant === 'string' ? props.variant : 'primary'
    const isLight = variant === 'light'
    const bgColor = props.backgroundToken
      ? resolveBrandColor(props.backgroundToken, isLight ? 'surface-light' : 'brand-primary', isV1)
      : isLight
        ? BRAND_COLOR_TOKENS['surface-light']
        : BRAND_COLOR_TOKENS['brand-primary']
    const textColor = props.colorToken
      ? resolveBrandColor(props.colorToken, isLight ? 'ink-dark' : 'surface-light', isV1)
      : isLight
        ? BRAND_COLOR_TOKENS['ink-dark']
        : BRAND_COLOR_TOKENS['surface-light']

    return (
      <div
        style={{
          ...style,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: element.style?.borderRadius ?? 999,
          backgroundColor: bgColor,
          color: textColor,
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: '0.02em',
          padding: element.style?.padding ?? '0 24px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.22)',
        }}
      >
        {text}
      </div>
    )
  }

  if (element.type === 'logo') {
    const color = resolveBrandColor(props.colorToken, 'surface-light', isV1)
    return (
      <div
        style={{
          ...style,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          color,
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
            backgroundColor: BRAND_COLOR_TOKENS['brand-primary'],
            border: `3px solid ${color}`,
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
    const radius =
      element.style?.borderRadius ?? (typeof props.borderRadius === 'number' ? props.borderRadius : 16)
    const objectPosition =
      typeof props.objectPosition === 'string' ? props.objectPosition : '50% 50%'
    return (
      <div style={{ ...style, overflow: 'hidden', borderRadius: radius }}>
        <Img
          src={resolveAssetUrl(rawUrl, rendererLocalOrigin)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition }}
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
  const color = resolveBrandColor(props.colorToken, 'surface-light', isV1)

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
  isV1,
  animated,
  rendererLocalOrigin,
}: {
  scene: SocialScene
  isV1: boolean
  animated: boolean
  rendererLocalOrigin?: string
}) {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()

  const bgPreset: AnimationPreset = isV1
    ? animated
      ? 'ken-burns'
      : 'none'
    : (scene.background.animation ?? (animated ? 'ken-burns' : 'none'))
  const bgAnim = computeAnimationStyle(bgPreset, frame, 0, 15, durationInFrames, animated)

  const v1TextOpacity =
    isV1 && animated
      ? interpolate(frame, [0, 12], [0, 1], { extrapolateRight: 'clamp' })
      : 1

  let sceneOpacity = 1
  if (!isV1 && animated && scene.transition === 'fade') {
    const fadeIn = interpolate(frame, [0, 10], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    const fadeOutStart = Math.max(10, durationInFrames - 8)
    const fadeOut = interpolate(frame, [fadeOutStart, Math.max(fadeOutStart + 1, durationInFrames)], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    sceneOpacity = Math.min(fadeIn, fadeOut)
  }

  const bgColor = scene.background.colorToken
    ? resolveBrandColor(scene.background.colorToken, 'surface-dark', false)
    : resolveBrandColor(scene.background.color, 'surface-dark', isV1)
  const rawBgUrl = scene.background.type === 'media' ? scene.background.imageUrl : undefined

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor, overflow: 'hidden', opacity: sceneOpacity }}>
      {rawBgUrl ? (
        <Img
          src={resolveAssetUrl(rawBgUrl, rendererLocalOrigin)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: scene.background.objectPosition ?? '50% 50%',
            transform: bgAnim.transform,
            opacity: bgAnim.opacity,
          }}
        />
      ) : null}

      <AbsoluteFill style={{ opacity: v1TextOpacity }}>
        {scene.elements.map((el) => (
          <ElementNode
            key={el.id}
            element={el}
            isV1={isV1}
            animated={animated}
            frame={frame}
            sceneDurationFrames={durationInFrames}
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
  const isV1 = sceneJson.schemaVersion === 1

  if (!sceneJson.scenes || sceneJson.scenes.length === 0) {
    return <AbsoluteFill style={{ backgroundColor: BRAND_COLOR_TOKENS['surface-dark'] }} />
  }

  if (!animated) {
    return (
      <SceneView
        scene={sceneJson.scenes[0]}
        isV1={isV1}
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
              isV1={isV1}
              animated
              rendererLocalOrigin={rendererLocalOrigin}
            />
          </Series.Sequence>
        )
      })}
    </Series>
  )
}

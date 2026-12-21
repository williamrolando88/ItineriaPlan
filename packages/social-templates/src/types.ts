export {
  ALLOWED_ASPECT_RATIOS,
  ALLOWED_ELEMENT_TYPES,
  ANIMATION_PRESETS,
  BRAND_COLOR_TOKENS,
  SCENE_LIMITS,
  SCENE_TRANSITIONS,
  hasOnlyAllowedImageUrls,
  isAllowedSocialImageUrl,
  isBrandColorToken,
  resolveBrandColor,
  resolveSceneMediaUrls,
  validateSceneJson,
  type AnimationPreset,
  type AspectRatio,
  type BrandColorToken,
  type ElementAnimation,
  type ElementBox,
  type ElementStyle,
  type MediaType,
  type SceneJson,
  type SceneTransition,
  type SceneValidationResult,
  type SocialElement,
  type SocialElementType,
  type SocialScene,
} from './validator.mjs'

import type { SceneJson } from './validator.mjs'

export interface CanvasDimensions {
  width: number
  height: number
}

export function getCanvasDimensions(aspectRatio: string): CanvasDimensions {
  switch (aspectRatio) {
    case '1:1':
      return { width: 1080, height: 1080 }
    case '9:16':
      return { width: 1080, height: 1920 }
    case '4:5':
    default:
      return { width: 1080, height: 1350 }
  }
}

export function getTotalDurationInFrames(sceneJson: SceneJson): number {
  const fps = Math.max(1, sceneJson.fps || 30)
  if (sceneJson.mediaType === 'image') {
    return 1
  }
  const total = sceneJson.scenes.reduce((acc, scene) => {
    const frames = Math.max(1, Math.round((scene.durationSec || 3) * fps))
    return acc + frames
  }, 0)
  return Math.max(1, total)
}

const INTERNAL_IMMICH_RE =
  /^\/api\/internal\/immich\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(original|thumbnail)$/i

/**
 * Rewrites internal Immich proxy paths to the browser-authenticated preview route.
 */
export function resolveBrowserImageUrl(url: string): string {
  const match = INTERNAL_IMMICH_RE.exec(url)
  if (match) {
    return `/social/immich/${match[1]}/preview`
  }
  return url
}

/**
 * Rewrites internal Immich proxy paths to the renderer's local authenticated proxy.
 */
export function resolveRendererImageUrl(url: string, rendererLocalOrigin: string): string {
  const match = INTERNAL_IMMICH_RE.exec(url)
  if (match) {
    return `${rendererLocalOrigin}/_proxy/immich/${match[1]}/${match[2]}`
  }
  return url
}

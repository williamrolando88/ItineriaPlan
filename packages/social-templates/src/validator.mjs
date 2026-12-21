export const ALLOWED_ASPECT_RATIOS = ['4:5', '1:1', '9:16']

/**
 * Closed palette mapped from @itineriaplan/brand (packages/brand/tokens.css).
 * SceneJson v2 specs may only reference these token keys (no arbitrary hex colors).
 */
export const BRAND_COLOR_TOKENS = {
  'surface-light': '#f4f1de',
  'surface-elevated': '#eae6cf',
  'surface-muted': '#d7d4c3',
  'surface-dark': '#121714',
  'surface-dark-elevated': '#161d19',
  'brand-card': '#fbf9ee',
  'brand-card-dark': '#19201c',
  'ink-dark': '#2c2f33',
  'ink-secondary': '#43474c',
  'ink-muted': '#656a70',
  'brand-primary': '#306349',
  'brand-primary-hover': '#3c7357',
  'brand-accent': '#58816e',
  'brand-star': '#d97706',
  'brand-border': '#e5e1cc',
  'brand-border-dark': '#242e28',
  'transparent': 'transparent',
}

export const ALLOWED_ELEMENT_TYPES = [
  'text',
  'badge',
  'image',
  'logo',
  'gradient',
  'card',
  'shape',
  'divider',
  'list',
]

export const ANIMATION_PRESETS = ['none', 'fade-in', 'slide-up', 'ken-burns', 'scale-in']
export const SCENE_TRANSITIONS = ['cut', 'fade']

export const SCENE_LIMITS = {
  MAX_SCENES: 10,
  MAX_TOTAL_DURATION_SEC: 60,
  MAX_ELEMENTS_PER_SCENE: 25,
  MIN_FPS: 1,
  MAX_FPS: 60,
  MAX_LIST_ITEMS: 12,
  MAX_TEXT_LENGTH: 500,
}

export const INTERNAL_IMMICH_RE =
  /^\/api\/internal\/immich\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(original|thumbnail)$/i

const PRIVATE_HOST_RE =
  /^(localhost|0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i

const VALID_ANCHORS = new Set(['top-left', 'center', 'bottom-left'])
const VALID_ELEMENT_TYPES = new Set(ALLOWED_ELEMENT_TYPES)
const VALID_ANIMATIONS = new Set(ANIMATION_PRESETS)
const VALID_TRANSITIONS = new Set(SCENE_TRANSITIONS)
const VALID_ASPECT_RATIOS = new Set(ALLOWED_ASPECT_RATIOS)

const TOKEN_PROP_KEYS = [
  'colorToken',
  'backgroundToken',
  'borderColorToken',
  'fromToken',
  'toToken',
  'markerColorToken',
]

const DISALLOWED_RAW_COLOR_PROP_KEYS = [
  'color',
  'backgroundColor',
  'borderColor',
  'from',
  'to',
  'markerColor',
]

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

export function isBrandColorToken(value) {
  return (
    typeof value === 'string' && Object.prototype.hasOwnProperty.call(BRAND_COLOR_TOKENS, value)
  )
}

export function resolveBrandColor(value, fallback, allowLegacyRaw = false) {
  if (isBrandColorToken(value)) {
    return BRAND_COLOR_TOKENS[value]
  }
  if (allowLegacyRaw && typeof value === 'string' && value.trim().length > 0) {
    return value
  }
  return BRAND_COLOR_TOKENS[fallback]
}

export function isAllowedSocialImageUrl(url) {
  if (typeof url !== 'string') return false
  if (INTERNAL_IMMICH_RE.test(url)) {
    return true
  }
  try {
    const parsed = new URL(url)
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.includes('.') &&
      !PRIVATE_HOST_RE.test(parsed.hostname)
    )
  } catch {
    return false
  }
}

export function hasOnlyAllowedImageUrls(sceneJson) {
  if (!sceneJson || typeof sceneJson !== 'object' || !Array.isArray(sceneJson.scenes)) return true
  for (const scene of sceneJson.scenes) {
    if (!scene || typeof scene !== 'object') continue
    const bg = scene.background
    if (typeof bg?.imageUrl === 'string' && bg.imageUrl.length > 0) {
      if (!isAllowedSocialImageUrl(bg.imageUrl)) return false
    }
    const elements = scene.elements
    if (!Array.isArray(elements)) continue
    for (const el of elements) {
      if (!el || typeof el !== 'object') continue
      const props = el.props
      if (typeof props?.imageUrl === 'string' && props.imageUrl.length > 0) {
        if (!isAllowedSocialImageUrl(props.imageUrl)) return false
      }
    }
  }
  return true
}

/**
 * Resolves background.mediaId and image element props.mediaId into internal Immich proxy URLs
 * when an explicit imageUrl was not supplied.
 */
export function resolveSceneMediaUrls(sceneJson, mediaAssetMap) {
  if (!mediaAssetMap || mediaAssetMap.size === 0 || !Array.isArray(sceneJson?.scenes)) {
    return sceneJson
  }
  const cloned = structuredClone(sceneJson)
  for (const scene of cloned.scenes) {
    if (!isPlainObject(scene)) continue
    if (isPlainObject(scene.background)) {
      const bg = scene.background
      if (typeof bg.mediaId === 'string' && !bg.imageUrl) {
        const assetId = mediaAssetMap.get(bg.mediaId)
        if (assetId) {
          bg.imageUrl = `/api/internal/immich/${assetId}/original`
        }
      }
    }
    if (Array.isArray(scene.elements)) {
      for (const el of scene.elements) {
        if (!isPlainObject(el) || !isPlainObject(el.props)) continue
        if (typeof el.props.mediaId === 'string' && !el.props.imageUrl) {
          const assetId = mediaAssetMap.get(el.props.mediaId)
          if (assetId) {
            el.props.imageUrl = `/api/internal/immich/${assetId}/original`
          }
        }
      }
    }
  }
  return cloned
}

function validateBox(box, path) {
  if (!isPlainObject(box)) return `${path}.box must be an object`
  const { x, y, w, h, anchor } = box
  if (!isFiniteNumber(x) || x < 0 || x > 100) return `${path}.box.x must be in 0..100`
  if (!isFiniteNumber(y) || y < 0 || y > 100) return `${path}.box.y must be in 0..100`
  if (!isFiniteNumber(w) || w <= 0 || w > 100) return `${path}.box.w must be in (0, 100]`
  if (!isFiniteNumber(h) || h <= 0 || h > 100) return `${path}.box.h must be in (0, 100]`
  if (anchor !== undefined && (typeof anchor !== 'string' || !VALID_ANCHORS.has(anchor))) {
    return `${path}.box.anchor must be top-left, center, or bottom-left`
  }
  return null
}

function validateElementV2(el, path) {
  if (typeof el.id !== 'string' || el.id.trim().length === 0 || el.id.length > 64) {
    return `${path}.id must be a non-empty string (<= 64 chars)`
  }
  if (typeof el.type !== 'string' || !VALID_ELEMENT_TYPES.has(el.type)) {
    return `${path}.type '${String(el.type)}' is not allowed`
  }

  const boxErr = validateBox(el.box, path)
  if (boxErr) return boxErr

  if (el.animation !== undefined) {
    if (!isPlainObject(el.animation)) return `${path}.animation must be an object`
    const { preset, enterFrame, durationFrames } = el.animation
    if (typeof preset !== 'string' || !VALID_ANIMATIONS.has(preset)) {
      return `${path}.animation.preset '${String(preset)}' is not allowed`
    }
    if (
      enterFrame !== undefined &&
      (!isFiniteNumber(enterFrame) ||
        !Number.isInteger(enterFrame) ||
        enterFrame < 0 ||
        enterFrame > 1800)
    ) {
      return `${path}.animation.enterFrame must be an integer in 0..1800`
    }
    if (
      durationFrames !== undefined &&
      (!isFiniteNumber(durationFrames) ||
        !Number.isInteger(durationFrames) ||
        durationFrames < 1 ||
        durationFrames > 600)
    ) {
      return `${path}.animation.durationFrames must be an integer in 1..600`
    }
  }

  if (el.style !== undefined) {
    if (!isPlainObject(el.style)) return `${path}.style must be an object`
    const { zIndex, padding, borderRadius, opacity } = el.style
    if (
      zIndex !== undefined &&
      (!isFiniteNumber(zIndex) || !Number.isInteger(zIndex) || zIndex < -100 || zIndex > 1000)
    ) {
      return `${path}.style.zIndex must be an integer in -100..1000`
    }
    if (padding !== undefined && (!isFiniteNumber(padding) || padding < 0 || padding > 200)) {
      return `${path}.style.padding must be in 0..200`
    }
    if (
      borderRadius !== undefined &&
      (!isFiniteNumber(borderRadius) || borderRadius < 0 || borderRadius > 999)
    ) {
      return `${path}.style.borderRadius must be in 0..999`
    }
    if (opacity !== undefined && (!isFiniteNumber(opacity) || opacity < 0 || opacity > 1)) {
      return `${path}.style.opacity must be in 0..1`
    }
  }

  const props = el.props
  if (!isPlainObject(props)) return `${path}.props must be an object`

  for (const key of DISALLOWED_RAW_COLOR_PROP_KEYS) {
    if (props[key] !== undefined) {
      return `${path}.props.${key} is not allowed in v2; use brand color tokens`
    }
  }
  for (const key of TOKEN_PROP_KEYS) {
    if (props[key] !== undefined && !isBrandColorToken(props[key])) {
      return `${path}.props.${key} '${String(props[key])}' is not a valid brand color token`
    }
  }

  if (el.type === 'image') {
    if (typeof props.imageUrl !== 'string' || !isAllowedSocialImageUrl(props.imageUrl)) {
      return `${path}.props.imageUrl is missing or disallowed`
    }
  } else if (props.imageUrl !== undefined) {
    if (typeof props.imageUrl !== 'string' || !isAllowedSocialImageUrl(props.imageUrl)) {
      return `${path}.props.imageUrl is disallowed`
    }
  }

  if (el.type === 'text' || el.type === 'badge') {
    if (
      props.text !== undefined &&
      (typeof props.text !== 'string' || props.text.length > SCENE_LIMITS.MAX_TEXT_LENGTH)
    ) {
      return `${path}.props.text must be a string (<= ${SCENE_LIMITS.MAX_TEXT_LENGTH} chars)`
    }
  }

  if (el.type === 'list') {
    if (
      !Array.isArray(props.items) ||
      props.items.length === 0 ||
      props.items.length > SCENE_LIMITS.MAX_LIST_ITEMS
    ) {
      return `${path}.props.items must be a non-empty array (<= ${SCENE_LIMITS.MAX_LIST_ITEMS} items)`
    }
    for (let i = 0; i < props.items.length; i++) {
      const item = props.items[i]
      if (typeof item !== 'string' || item.trim().length === 0 || item.length > 240) {
        return `${path}.props.items[${i}] must be a non-empty string (<= 240 chars)`
      }
    }
  }

  return null
}

/**
 * Single-source-of-truth validator for SceneJson v1 (retrocompatible) and v2 (agent-generated).
 * Pure zero-dep ESM shared by Studio, Renderer, and SocialComposition.
 */
export function validateSceneJson(input) {
  if (!isPlainObject(input)) {
    return { ok: false, error: 'sceneJson must be an object' }
  }

  const version = input.schemaVersion
  if (version !== 1 && version !== 2) {
    return { ok: false, error: 'schemaVersion must be 1 or 2' }
  }

  const mediaType = input.mediaType
  if (mediaType !== 'image' && mediaType !== 'video') {
    return { ok: false, error: 'mediaType must be image or video' }
  }

  const aspectRatio = input.aspectRatio
  if (typeof aspectRatio !== 'string' || aspectRatio.trim().length === 0) {
    return { ok: false, error: 'aspectRatio must be a non-empty string' }
  }
  if (version === 2 && !VALID_ASPECT_RATIOS.has(aspectRatio)) {
    return { ok: false, error: `aspectRatio '${aspectRatio}' must be 4:5, 1:1, or 9:16` }
  }

  const fps = input.fps ?? 30
  if (!isFiniteNumber(fps) || fps < SCENE_LIMITS.MIN_FPS || fps > SCENE_LIMITS.MAX_FPS) {
    return { ok: false, error: `fps must be in ${SCENE_LIMITS.MIN_FPS}..${SCENE_LIMITS.MAX_FPS}` }
  }

  if (!Array.isArray(input.scenes) || input.scenes.length === 0) {
    return { ok: false, error: 'scenes must be a non-empty array' }
  }
  if (input.scenes.length > SCENE_LIMITS.MAX_SCENES) {
    return { ok: false, error: `scenes exceeds maximum of ${SCENE_LIMITS.MAX_SCENES}` }
  }

  if (!hasOnlyAllowedImageUrls(input)) {
    return { ok: false, error: 'sceneJson contains disallowed imageUrl' }
  }

  let totalDurationSec = 0

  for (let sIdx = 0; sIdx < input.scenes.length; sIdx++) {
    const scene = input.scenes[sIdx]
    const sPath = `scenes[${sIdx}]`
    if (!isPlainObject(scene)) {
      return { ok: false, error: `${sPath} must be an object` }
    }
    if (typeof scene.id !== 'string' || scene.id.trim().length === 0) {
      return { ok: false, error: `${sPath}.id must be a non-empty string` }
    }

    const durationSec = scene.durationSec ?? (mediaType === 'image' ? 1 : 3)
    if (
      !isFiniteNumber(durationSec) ||
      durationSec <= 0 ||
      durationSec > SCENE_LIMITS.MAX_TOTAL_DURATION_SEC
    ) {
      return {
        ok: false,
        error: `${sPath}.durationSec must be in (0, ${SCENE_LIMITS.MAX_TOTAL_DURATION_SEC}]`,
      }
    }
    totalDurationSec += durationSec

    if (!isPlainObject(scene.background)) {
      return { ok: false, error: `${sPath}.background must be an object` }
    }
    const bg = scene.background
    if (bg.type !== 'media' && bg.type !== 'color') {
      return { ok: false, error: `${sPath}.background.type must be media or color` }
    }
    if (
      typeof bg.imageUrl === 'string' &&
      bg.imageUrl.length > 0 &&
      !isAllowedSocialImageUrl(bg.imageUrl)
    ) {
      return { ok: false, error: `${sPath}.background.imageUrl is disallowed` }
    }

    if (version === 2) {
      if (
        bg.type === 'media' &&
        (typeof bg.imageUrl !== 'string' || !isAllowedSocialImageUrl(bg.imageUrl))
      ) {
        return { ok: false, error: `${sPath}.background.imageUrl is missing or disallowed` }
      }
      if (
        scene.transition !== undefined &&
        (typeof scene.transition !== 'string' || !VALID_TRANSITIONS.has(scene.transition))
      ) {
        return { ok: false, error: `${sPath}.transition must be cut or fade` }
      }
      if (bg.colorToken !== undefined && !isBrandColorToken(bg.colorToken)) {
        return {
          ok: false,
          error: `${sPath}.background.colorToken '${String(bg.colorToken)}' is not a valid brand color token`,
        }
      }
      if (bg.color !== undefined && !isBrandColorToken(bg.color)) {
        return {
          ok: false,
          error: `${sPath}.background.color is not allowed in v2; use colorToken`,
        }
      }
      if (
        bg.animation !== undefined &&
        (typeof bg.animation !== 'string' || !VALID_ANIMATIONS.has(bg.animation))
      ) {
        return {
          ok: false,
          error: `${sPath}.background.animation '${String(bg.animation)}' is not allowed`,
        }
      }
    }

    if (!Array.isArray(scene.elements)) {
      return { ok: false, error: `${sPath}.elements must be an array` }
    }
    if (scene.elements.length > SCENE_LIMITS.MAX_ELEMENTS_PER_SCENE) {
      return {
        ok: false,
        error: `${sPath}.elements exceeds maximum of ${SCENE_LIMITS.MAX_ELEMENTS_PER_SCENE}`,
      }
    }

    for (let eIdx = 0; eIdx < scene.elements.length; eIdx++) {
      const el = scene.elements[eIdx]
      const ePath = `${sPath}.elements[${eIdx}]`
      if (!isPlainObject(el)) {
        return { ok: false, error: `${ePath} must be an object` }
      }
      if (version === 2) {
        const err = validateElementV2(el, ePath)
        if (err) return { ok: false, error: err }
      } else {
        const boxErr = validateBox(el.box, ePath)
        if (boxErr) return { ok: false, error: boxErr }
      }
    }
  }

  if (totalDurationSec > SCENE_LIMITS.MAX_TOTAL_DURATION_SEC) {
    return {
      ok: false,
      error: `Total duration (${totalDurationSec}s) exceeds maximum of ${SCENE_LIMITS.MAX_TOTAL_DURATION_SEC}s`,
    }
  }

  return { ok: true, value: input }
}

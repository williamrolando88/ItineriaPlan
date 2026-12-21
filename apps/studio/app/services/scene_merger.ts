import type { MediaType, SceneJson, SocialScene } from '#types/social'

interface SceneContentInput {
  mediaId?: string
  imageUrl?: string
  objectPosition?: string
  [elementId: string]: unknown
}

export interface ContentMergeInput {
  scenes?: SceneContentInput[]
  [elementId: string]: unknown
}

const INTERNAL_IMMICH_URL_REGEX =
  /^\/api\/internal\/immich\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/(original|thumbnail)$/i

const PRIVATE_HOST_REGEX =
  /^(localhost|0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i

export function isAllowedImageUrl(url: string): boolean {
  if (INTERNAL_IMMICH_URL_REGEX.test(url)) {
    return true
  }
  try {
    const parsed = new URL(url)
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.includes('.') &&
      !PRIVATE_HOST_REGEX.test(parsed.hostname)
    )
  } catch {
    return false
  }
}

export function hasOnlyAllowedImageUrls(sceneJson: Record<string, unknown>): boolean {
  const scenes = sceneJson.scenes
  if (!Array.isArray(scenes)) return true
  for (const scene of scenes) {
    if (!scene || typeof scene !== 'object') continue
    const bg = (scene as { background?: { imageUrl?: unknown } }).background
    if (typeof bg?.imageUrl === 'string' && bg.imageUrl.length > 0) {
      if (!isAllowedImageUrl(bg.imageUrl)) return false
    }
    const elements = (scene as { elements?: unknown }).elements
    if (!Array.isArray(elements)) continue
    for (const el of elements) {
      if (!el || typeof el !== 'object') continue
      const props = (el as { props?: { imageUrl?: unknown } }).props
      if (typeof props?.imageUrl === 'string' && props.imageUrl.length > 0) {
        if (!isAllowedImageUrl(props.imageUrl)) return false
      }
    }
  }
  return true
}

/**
 * Merges pure content payload from n8n into a template's layoutJson skeleton,
 * resolving Immich internal proxy URLs when mediaAssetMap provides an immichAssetId.
 */
export function mergeContentIntoLayout(
  layoutJson: Record<string, unknown>,
  content: ContentMergeInput | undefined,
  mediaAssetMap: Map<string, string>,
  fallback: { templateSlug: string; mediaType: MediaType; aspectRatio: string }
): SceneJson {
  const base = structuredClone(layoutJson) as Partial<SceneJson>
  const scenes: SocialScene[] = Array.isArray(base.scenes) ? base.scenes : []

  const contentScenes = Array.isArray(content?.scenes) ? content.scenes : []

  const mergedScenes = scenes.map((scene, idx) => {
    const patch = contentScenes[idx] ?? (idx === 0 ? content : undefined)
    if (!patch || typeof patch !== 'object') {
      return scene
    }

    const nextBackground = { ...scene.background }
    const mediaId = typeof patch.mediaId === 'string' ? patch.mediaId : nextBackground.mediaId
    if (mediaId) {
      nextBackground.mediaId = mediaId
      const immichAssetId = mediaAssetMap.get(mediaId)
      if (immichAssetId) {
        nextBackground.imageUrl = `/api/internal/immich/${immichAssetId}/original`
      }
    }
    if (typeof patch.imageUrl === 'string' && isAllowedImageUrl(patch.imageUrl)) {
      nextBackground.imageUrl = patch.imageUrl
    }
    if (typeof patch.objectPosition === 'string') {
      nextBackground.objectPosition = patch.objectPosition
    }

    const nextElements = (scene.elements ?? []).map((el) => {
      const value = patch[el.id]
      if (typeof value === 'string') {
        return { ...el, props: { ...el.props, text: value } }
      }
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        return { ...el, props: { ...el.props, ...(value as Record<string, unknown>) } }
      }
      return el
    })

    return {
      ...scene,
      background: nextBackground,
      elements: nextElements,
    }
  })

  return {
    schemaVersion: 1,
    templateSlug: base.templateSlug ?? fallback.templateSlug,
    mediaType: base.mediaType ?? fallback.mediaType,
    aspectRatio: base.aspectRatio ?? fallback.aspectRatio,
    fps: base.fps ?? 30,
    scenes: mergedScenes,
  }
}

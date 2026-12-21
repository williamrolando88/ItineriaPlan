import {
  isAllowedSocialImageUrl,
  type MediaType,
  type SceneJson,
  type SocialScene,
} from '@itineriaplan/social-templates/validator'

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
        nextBackground.type = 'media'
      }
    }
    if (typeof patch.imageUrl === 'string' && isAllowedSocialImageUrl(patch.imageUrl)) {
      nextBackground.imageUrl = patch.imageUrl
      nextBackground.type = 'media'
    }
    if (typeof patch.objectPosition === 'string') {
      nextBackground.objectPosition = patch.objectPosition
    }

    const nextElements = (scene.elements ?? []).map((el) => {
      const value = patch[el.id]
      if (typeof value === 'string') {
        return { ...el, props: { ...el.props, text: value } }
      }
      if (el.type === 'list' && Array.isArray(value)) {
        return { ...el, props: { ...el.props, items: value } }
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
    schemaVersion: base.schemaVersion === 2 ? 2 : 1,
    templateSlug: base.templateSlug ?? fallback.templateSlug,
    mediaType: base.mediaType ?? fallback.mediaType,
    aspectRatio: base.aspectRatio ?? fallback.aspectRatio,
    fps: base.fps ?? 30,
    scenes: mergedScenes,
  }
}

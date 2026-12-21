import {
  validateSceneJson as validateTemplateSceneJson,
  type SceneJson,
} from '@itineriaplan/social-templates/validator'

export {
  ALLOWED_ASPECT_RATIOS,
  ALLOWED_ELEMENT_TYPES,
  ANIMATION_PRESETS,
  BRAND_COLOR_TOKENS,
  SCENE_LIMITS,
  SCENE_TRANSITIONS,
  hasOnlyAllowedImageUrls,
  isAllowedSocialImageUrl as isAllowedImageUrl,
  resolveSceneMediaUrls,
} from '@itineriaplan/social-templates/validator'

export type SceneValidationResult =
  { ok: true; value: Record<string, unknown> } | { ok: false; error: string }

export function validateSceneJson(input: unknown): SceneValidationResult {
  const res = validateTemplateSceneJson(input)
  if (!res.ok) return res
  return { ok: true, value: res.value as unknown as Record<string, unknown> }
}

export type { SceneJson }

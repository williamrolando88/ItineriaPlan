export declare const ALLOWED_ASPECT_RATIOS: readonly ['4:5', '1:1', '9:16']
export type AspectRatio = (typeof ALLOWED_ASPECT_RATIOS)[number]

export declare const BRAND_COLOR_TOKENS: {
  readonly 'surface-light': '#f4f1de'
  readonly 'surface-elevated': '#eae6cf'
  readonly 'surface-muted': '#d7d4c3'
  readonly 'surface-dark': '#121714'
  readonly 'surface-dark-elevated': '#161d19'
  readonly 'brand-card': '#fbf9ee'
  readonly 'brand-card-dark': '#19201c'
  readonly 'ink-dark': '#2c2f33'
  readonly 'ink-secondary': '#43474c'
  readonly 'ink-muted': '#656a70'
  readonly 'brand-primary': '#306349'
  readonly 'brand-primary-hover': '#3c7357'
  readonly 'brand-accent': '#58816e'
  readonly 'brand-star': '#d97706'
  readonly 'brand-border': '#e5e1cc'
  readonly 'brand-border-dark': '#242e28'
  readonly 'transparent': 'transparent'
}

export type BrandColorToken = keyof typeof BRAND_COLOR_TOKENS

export declare const ALLOWED_ELEMENT_TYPES: readonly [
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
export type SocialElementType = (typeof ALLOWED_ELEMENT_TYPES)[number]

export declare const ANIMATION_PRESETS: readonly [
  'none',
  'fade-in',
  'slide-up',
  'ken-burns',
  'scale-in',
]
export type AnimationPreset = (typeof ANIMATION_PRESETS)[number]

export declare const SCENE_TRANSITIONS: readonly ['cut', 'fade']
export type SceneTransition = (typeof SCENE_TRANSITIONS)[number]

export declare const INTERNAL_IMMICH_RE: RegExp

export declare const SCENE_LIMITS: {
  readonly MAX_SCENES: 10
  readonly MAX_TOTAL_DURATION_SEC: 60
  readonly MAX_ELEMENTS_PER_SCENE: 25
  readonly MIN_FPS: 1
  readonly MAX_FPS: 60
  readonly MAX_LIST_ITEMS: 12
  readonly MAX_TEXT_LENGTH: 500
}

export type MediaType = 'image' | 'video'

export interface ElementBox {
  x: number
  y: number
  w: number
  h: number
  anchor?: 'top-left' | 'center' | 'bottom-left'
}

export interface ElementAnimation {
  preset: AnimationPreset
  enterFrame?: number
  durationFrames?: number
}

export interface ElementStyle {
  zIndex?: number
  padding?: number
  borderRadius?: number
  opacity?: number
}

export interface SocialElement {
  id: string
  type: SocialElementType
  box: ElementBox
  props: Record<string, unknown>
  animation?: ElementAnimation
  style?: ElementStyle
}

export interface SocialScene {
  id: string
  durationSec: number
  transition?: SceneTransition
  background: {
    type: 'media' | 'color'
    mediaId?: string
    imageUrl?: string
    objectPosition?: string
    color?: string
    colorToken?: BrandColorToken
    animation?: AnimationPreset
  }
  elements: SocialElement[]
}

export interface SceneJson {
  schemaVersion: 1 | 2
  templateSlug?: string
  mediaType: MediaType
  aspectRatio: string
  fps: number
  scenes: SocialScene[]
}

export type SceneValidationResult =
  | { ok: true; value: SceneJson }
  | { ok: false; error: string }

export declare function isBrandColorToken(value: unknown): value is BrandColorToken
export declare function resolveBrandColor(
  value: unknown,
  fallback: BrandColorToken,
  allowLegacyRaw?: boolean
): string
export declare function isAllowedSocialImageUrl(url: string): boolean
export declare function hasOnlyAllowedImageUrls(sceneJson: { scenes?: unknown }): boolean
export declare function resolveSceneMediaUrls(
  sceneJson: Record<string, unknown>,
  mediaAssetMap: Map<string, string>
): Record<string, unknown>
export declare function validateSceneJson(input: unknown): SceneValidationResult

import type { ComponentType } from 'react'
import { Composition } from 'remotion'
import {
  DEFAULT_TEMPLATES,
  SocialComposition,
  getCanvasDimensions,
  getTotalDurationInFrames,
  type SceneJson,
  type SocialCompositionProps,
} from '@itineriaplan/social-templates'

const DEFAULT_PROPS: Record<string, unknown> = {
  sceneJson: DEFAULT_TEMPLATES[0].layoutJson,
}

export function RemotionRoot() {
  return (
    <Composition
      id="SocialPost"
      component={SocialComposition as unknown as ComponentType<Record<string, unknown>>}
      durationInFrames={1}
      fps={30}
      width={1080}
      height={1350}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={({ props }) => {
        const sceneJson = (props as unknown as SocialCompositionProps).sceneJson as SceneJson
        const { width, height } = getCanvasDimensions(sceneJson.aspectRatio)
        const fps = Math.max(1, sceneJson.fps || 30)
        const durationInFrames = getTotalDurationInFrames(sceneJson)
        return { width, height, fps, durationInFrames }
      }}
    />
  )
}

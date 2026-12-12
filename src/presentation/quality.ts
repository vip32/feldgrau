/** @file Defines the drawing buffer limits, texture sizes and effect budgets of the four presets. */

import type { Size } from './view'

export const presets = {
  low:    { height: 720,  texture: 512,  shadows: 2, density: .25 },
  medium: { height: 1080, texture: 1024, shadows: 4, density: .5 },
  high:   { height: 1440, texture: 2048, shadows: 5, density: 1 },
  ultra:  { height: 2160, texture: 4096, shadows: 8, density: 1 },
} as const
export type Quality = keyof typeof presets
export const initialQuality: Quality = 'high'

/**
 * Return drawing pixels per CSS pixel, limited to the preset's 16:9 envelope
 * and the device's native scale. DOM controls always retain full resolution.
 */
export function pixelRatio(size: Size, density: number, quality: Quality) {
  const height = presets[quality].height
  return Math.min(density, height / size.height, Math.round(height * 16 / 9) / size.width)
}

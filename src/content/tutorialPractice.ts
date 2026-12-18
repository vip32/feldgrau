/** @file Scripted choices and their local consequences on the bunker practice table. */

import type { icon } from '../ui/icons'

type Action = {
  label: string
  key?: string
  icon?: Parameters<typeof icon>[0]
  pin?: string
}

export type Step = {
  prompt: string
  next: Readonly<Record<string, string>>
  rm?: number
  points?: number
  post?: number
  result?: 'success' | 'retry'
}

export type Drill = {
  description: string
  actions: Readonly<Record<string, Action>>
  steps: Readonly<Record<string, Step>>
}

/** Return the next scripted step, keeping the current one for unavailable or stale input. */
export function choose(drill: Drill, at: string, action: string): string {
  const next = drill.steps[at]?.next
  return next && Object.hasOwn(next, action) ? next[action] : at
}

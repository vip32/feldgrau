/** @file A station file's inspectable configuration, elevated lens and disposable miniature. */

import type { Scene } from '@babylonjs/core/scene'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { ArchiveId } from '../content/archive'
import type { Post } from '../simulation/run'
import { machines } from './archiveMachines'

export type Selection = { id: ArchiveId, member: number | null, upgrade: Post['upgrade'], mastered: boolean }
export type Orbit = { yaw: number, elevation: number, zoom: number }
export interface Subject {
  root: TransformNode
  /** Sample seconds on the local inspection clock. Zero is the pose for printed plates. */
  sample(seconds: number): void
  /** Release just this group and its materials. */
  dispose(): void
}

/** Build only the selected file on the borrowed scene. Units face local positive X. */
export function buildSubject(scene: Scene, selection: Selection): Subject {
  const { id } = selection
  switch (id) {
    case 'truck': case 'tank': case 'car': case 'reserve': case 'stuka': case 'flight':
      return machines(scene, id)
    default: throw new Error('Unsupported archive figure')
  }
}

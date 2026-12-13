/** @file Expose the standalone version 9 fixture to strict TypeScript replay tests. */

/** Return the recorded wave nine checkpoint serialized at the requested benchmark speed. */
export function currentWave(speed: 1 | 3): string

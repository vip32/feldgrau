/** @file Replays the fixed Soldier benchmark route under station rules version 9. */

/** Return the recorded ninth save at the requested speed, ready for the production loader. */
export function currentWave(speed) {
  return JSON.stringify({
    version: 9, seed: 1942, difficulty: 'soldier', training: false, instructor: null, wave: 9, tick: 11188, speed,
    commands: [
      { tick: 0, order: { kind: 'occupy', id: 'store' } },
      { tick: 0, order: { kind: 'capacity', id: 'store' } },
      { tick: 0, order: { kind: 'occupy', id: 'depot' } },
      { tick: 0, order: { kind: 'capacity', id: 'depot' } },
      { tick: 0, order: { kind: 'delivery' } },
      { tick: 4300, order: { kind: 'reply', choice: 'schedule' } },
      { tick: 5880, order: { kind: 'priority' } },
      { tick: 6600, order: { kind: 'build', id: 'grid3' } },
      { tick: 6600, order: { kind: 'range', id: 'grid3' } },
      { tick: 6600, order: { kind: 'build', id: 'grid4' } },
      { tick: 8160, order: { kind: 'priority' } },
      { tick: 9000, order: { kind: 'assign', cargo: 'passengers' } },
      { tick: 9000, order: { kind: 'range', id: 'grid4' } },
      { tick: 10400, order: { kind: 'reserve', id: 'grid3' } },
      { tick: 10560, order: { kind: 'priority' } },
    ],
  })
}

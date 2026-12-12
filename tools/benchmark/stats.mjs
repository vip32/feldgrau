/** @file Computes frame pacing statistics for the yard camera benchmark. */

const round = value => Number(value.toFixed(2))

/**
 * Summarize a run without changing the order of its samples. Compute FPS over
 * the full elapsed time and use nearest rank for the 95th percentile.
 *
 * @param {number[]} intervals - Positive, finite frame intervals in milliseconds.
 * @returns Frame counts, mean FPS and timings in milliseconds. Round only the
 *   reported timings and FPS, counting stalls strictly above 50 ms before rounding.
 * @throws If samples are missing or invalid, or the duration or FPS overflows.
 */
export function summarize(intervals) {
  if (!Array.isArray(intervals) || intervals.length === 0) {
    throw new TypeError('Expected a non-empty array of frame intervals')
  }
  const sorted = [...intervals]
  if (sorted.some(ms => !Number.isFinite(ms) || ms <= 0)) {
    throw new RangeError('Frame intervals must be positive finite numbers')
  }
  const frames = sorted.length
  const durationMs = sorted.reduce((sum, ms) => sum + ms, 0)
  const fps = frames * 1000 / durationMs
  if (!Number.isFinite(durationMs) || !Number.isFinite(fps)) {
    throw new RangeError('Duration and FPS must be finite')
  }

  sorted.sort((a, b) => a - b)
  const mid = Math.floor(frames / 2)
  const median = frames % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  return {
    frames,
    durationMs: round(durationMs),
    fps: round(fps),
    medianMs: round(median),
    p95Ms: round(sorted[Math.ceil(frames * 0.95) - 1]),
    worstMs: round(sorted[frames - 1]),
    over50ms: sorted.filter(ms => ms > 50).length,
  }
}

/**
 * Pool the two zooms and following turn at each starting bearing across laps.
 * The same grouping works with archived yard-v1 interval files.
 *
 * @param {{intervalsMs: Record<string, number[]>}[]} runs - Timed laps, without warm-up.
 * @returns Frame statistics by angle in degrees and all bearings tied for the lowest reported FPS.
 * @throws If any leg is missing or empty, or a timing fails validation in summarize.
 */
export function summarizeBearings(runs) {
  const bearings = [34, 124, 214, 304]
  const byBearing = {}
  for (const bearing of bearings) {
    const intervals = runs.flatMap(({ intervalsMs }) => ['in', 'out', 'turn'].flatMap(motion => {
      const leg = bearing + '-' + motion
      const samples = intervalsMs[leg]
      if (!Array.isArray(samples) || !samples.length) throw new Error('Missing samples for ' + leg)
      return samples
    }))
    byBearing[bearing] = summarize(intervals)
  }
  const lowest = Math.min(...bearings.map(angle => byBearing[angle].fps))
  const slowestBearings = bearings.filter(angle => byBearing[angle].fps === lowest)
  return { byBearing, slowestBearings }
}

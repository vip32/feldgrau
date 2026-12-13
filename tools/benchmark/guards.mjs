/** @file Enforce consistent source labels, browser cache state and rendering hardware. */

/** Require a full revision for external builds and refuse a different label for a local build. */
export function buildLocation(directory, revision, head) {
  const source = revision ?? (directory ? undefined : head)
  if (!source || !/^[\da-f]{40}$/.test(source) || (!directory && head && head !== source)) {
    throw new Error('Use the production source revision. An external build requires BENCHMARK_REVISION')
  }
  return { directory: directory || 'dist', revision: source }
}

/** Reject empty or inconsistent script transfer counts before comparing loads. */
export function verifyCache(cache, load) {
  const { scripts, cachedScripts } = load
  const matches = (cache === 'cold' && cachedScripts === 0) || (cache === 'warm' && cachedScripts > 0)
  if (!matches || !Number.isInteger(scripts) || scripts < 1 || !Number.isInteger(cachedScripts) || cachedScripts > scripts) {
    throw new Error('Unexpected ' + cache + ' browser cache state ' + JSON.stringify(load))
  }
}

/** Validate the actual preset and physical drawing buffer. Reject emulated adapters. */
export function verifyGraphics(graphics, profile, viewport, expectedRenderer) {
  if (graphics.preset !== profile) throw new Error('Requested graphics preset was not applied')
  if (!graphics.renderer?.trim() || /swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(graphics.renderer)) {
    throw new Error('A hardware WebGL 2 renderer is required for baseline results')
  }
  if (expectedRenderer && !graphics.renderer.toLowerCase().includes(expectedRenderer.toLowerCase())) {
    throw new Error('WebGL did not select the requested renderer')
  }
  if (graphics.width !== viewport.width || graphics.height !== viewport.height) {
    throw new Error('Unexpected WebGL drawing buffer size')
  }
}

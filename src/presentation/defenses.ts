/** @file Installs manned roof and yard positions and directs the battle's reusable mesh pools. */

import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Scene } from '@babylonjs/core/scene'
import { positions } from '../content/field'
import { deckHeight, firingHeight, postOrigin } from '../content/post'
import { ticksPerSecond, type Post, type Run } from '../simulation/run'
import { Batch, surface } from './geometry'
import { infantry } from './infantry'
import { sweep } from './airRaid'

const iron = 0x363739, wood = 0x785545, snow = 0xc3cdd5
type Site = typeof positions[number]

// Booked freight appears beside the waiting porter, below the platform canopy.
function deliveredCases() {
  const b = new Batch()
  for (const [x, row] of [[-9.78, 0], [-8.49, 0], [-7.2, 0], [-9.78, 1], [-8.49, 1]]) {
    const y = 1.24 + row * .7, z = 2.84
    b.box(x, y, z, 1.24, .65, .93, 0x426c64, surface.timber)
    b.box(x, y + .285, z, 1.26, .105, .95, 0x729283)
    for (const side of [-.38, .38]) b.box(x + side, y, z, .13, .695, .98, 0xf2bc60)
    b.box(x, y + .08, z - .48, .33, .09, .05, iron)
  }
  return b
}

/** Return the clearance above a crew's head in yard metres for the post marker. */
export function signalHeight(site: Site, upgrade: Post['upgrade']) {
  return postOrigin(site, upgrade).y + (upgrade === 'aa' ? 1.76 : .91)
}

/**
 * Build the snow-capped ring in site coordinates. Vary fabric, skew
 * and the amount of snow retained on the upper row.
 */
export function foundation(site: Site) {
  const b = new Batch()
  const { x, z, height } = site
  const y = deckHeight(site)
  if (height) {
    for (const sign of [-1, 1]) {
      b.box(x + sign, y - .63, z, .24, 1.15, 2.48, wood, surface.timber)
      b.box(x, y - .42, z + sign * .82, 3.6, .21, .19, iron)
    }
  } else {
    b.cylinder(x, .05, z, 2.08, .1, 0x68605a, 'y', 12, 1.89)
    for (const sign of [-1, 1]) {
      b.box(x - sign * 1.47, .31, z - 1.27, .7, .55, .74, wood, surface.timber)
      b.box(x - sign * 1.47, .624, z - 1.27, .72, .08, .75, snow)
    }
  }
  b.cylinder(x, y - .112, z, 1.87, .207, 0x544536, 'y', 12, 1.86, surface.timber)
  b.cylinder(x, y, z, 1.22, .074, 0x484644, 'y', 12)
  const sack = [0x88765b, 0xaca183, 0x947b5c, 0xa18e6b]
  for (let tier = 0; tier < 3; tier++) {
    for (let i = 0; i < 10; i++) {
      const a = (i + .5 * tier) * Math.PI / 5
      const r = 1.57 - .051 * tier
      const dx = x + r * Math.cos(a), dz = z + r * Math.sin(a)
      const yaw = a + Math.PI / 2 + Math.sin(i * 3 + tier) * .069
      const top = y + .17 + tier * .3
      b.box(dx, top, dz, .93, .32, .581, sack[(i + 3 * tier) % sack.length], 0, yaw, .041)
      if (tier === 2) {
        b.box(dx, top + .165, dz, i % 3 ? .85 : .623, .066, .496, snow, surface.roof, yaw)
      }
    }
  }
  // An amber lantern on each flank keeps a completed post readable at dusk.
  for (const side of [-1, 1]) {
    const end = z + side * 1.529
    b.box(x, y + .73, end, .282, 1.49, .24, wood)
    b.box(x, y + 1.364, end, .257, .283, .257, 0xf0af48, surface.lit)
    b.box(x, y + 1.54, end, .35, .074, .342, iron)
  }
  return b
}

const firstCoat = { cloth: 0x4e5e55, trim: 0xaaa18a, cap: 0x313939 }
const secondCoat = { cloth: 0x69766c, trim: 0x8c7661, cap: 0x313939 }

/** Return the operator's field-grey coat, scarf and cap band colours. */
export function crewOutfit(second: boolean) {
  return second ? secondCoat : firstCoat
}

/** List operator positions in local deck metres, including the extra relief member. */
export function crewStations(upgrade: Post['upgrade'], mastered = false) {
  if (upgrade === 'aa') return [{ x: -.73, z: -.43, second: false }, { x: -.73, z: .43, second: true }]
  if (upgrade !== 'capacity') return [{ x: -.778, z: 0, second: false }]
  const stations = [{ x: -.778, z: -.43, second: false }, { x: -.778, z: .43, second: true }]
  if (mastered) stations.push({ x: .14, z: -1.06, second: true })
  return stations
}

// The two scarf and coat combinations belong to the same field-grey crew.
// A tilted torso and bent arms keep heads and shoulders separate above the wall.
function operator(b: Batch, x: number, z: number, second: boolean) {
  const { cloth: coat, trim, cap: dark } = crewOutfit(second)
  for (const sign of [-1, 1]) {
    b.box(x, .342, z + .139 * sign, .199, .667, .19, dark)
    b.beam([x + .072, 1.354, z + sign * .245], [x + .359, 1.092, z + sign * .242], .196, coat)
    b.beam([x + .358, 1.092, z + sign * .242], [x + .549, 1.29, z + sign * .161], .17, coat)
  }
  b.cylinder(x, .719, z, .356, .652, coat, 'y', 8, .238)
  b.cylinder(x + .044, 1.205, z, .243, .494, coat, 'y', 8, .29)
  b.cylinder(x + .024, 1.008, z, .272, .085, 0x473527, 'y', 8)
  b.cylinder(x + .131, 1.492, z, .227, .151, trim, 'y', 8)
  b.cylinder(x + .164, 1.621, z, .148, .206, 0xb88461, 'y', 8)
  b.cylinder(x + .142, 1.696, z, .237, .068, dark, 'y', 8)
  b.cylinder(x + .141, 1.788, z, .223, .166, coat, 'y', 8, .151)
  b.cylinder(x + .146, 1.876, z, .123, .028, snow, 'y', 8)
}

/** Build the water tower gallery relative to the deck. */
export function gallery() {
  const b = new Batch()
  b.cylinder(0, -.26, 0, 2.64, .22, iron, 'y', 16)
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    const x = 2.49 * Math.cos(a), z = 2.49 * Math.sin(a)
    b.box(x, .41, z, .093, 1.14, .093, iron)
    b.beam([x, .97, z], [2.49 * Math.cos(a + Math.PI / 8), .97, 2.49 * Math.sin(a + Math.PI / 8)], .089, snow)
    if (i % 2 === 0) b.box(x, .23, z, .26, .26, .26, 0xffb94a, surface.lit)
  }
  return b
}

function lookout(b: Batch, mastered: boolean) {
  b.cylinder(0, .74, 0, .49, 1.46, 0x4c5755, 'y', 10, .33, surface.steel)
  for (const sign of [-1, 1]) {
    const z = sign * .24
    b.beam([.02, 1.26, z], [1.01, 2.58, z], .19, iron, .2, surface.steel)
    b.beam([1.01, 2.58, z], [1.15, 2.77, z], .23, 0xe7bd6e)
    if (!mastered && sign < 0) continue
    b.beam([.13, .52, 0], [.35, 1.7, sign * .9], .16, iron)
    b.cylinder(.43, 1.82, sign * .9, .43, .69, 0x59645f, 'x', 12, .5, surface.steel)
    b.cylinder(.79, 1.82, sign * .9, .38, .05, 0xffce68, 'x', 12, .38, surface.lit)
  }
  return b
}

/** Build a post at the deck origin. Omit operators for a separately posed archive crew. */
export function crew(upgrade: Post['upgrade'], mastered = false, staffed = true) {
  const b = new Batch()
  const stations = crewStations(upgrade, mastered)
  if (upgrade === 'aa') {
    if (staffed) {
      for (const { x, z, second } of stations) operator(b, x, z, second)
    }
    return lookout(b, mastered)
  }
  const elevated = upgrade === 'range'
  const y = firingHeight(upgrade)
  // Exaggerated silhouettes distinguish the game roles from overhead.
  b.cylinder(0, .56, 0, .39, 1.12, iron, 'y', 8, .294, surface.steel)
  for (const { x, z, second } of stations.slice(0, 2)) {
    if (staffed) operator(b, x, z, second)
    b.box(.013, y - .135, z, .74, .55, .412, 0x46534a, surface.steel)
    b.box(.117, y + .155, z, .628, .088, .433, iron)
    b.box(.293, y - .043, z, .131, .591, .718, 0x596359, surface.steel)
    b.box(.291, y + .261, z, .137, .046, .73, snow)
    b.cylinder(.981, y, z, elevated ? .208 : .128, elevated ? 1.86 : 1.452, 0x292a2a,
      'x', 8, elevated ? .158 : .082, surface.steel)
    if (elevated) {
      b.box(.014, 1.624, -.38, .864, .661, .196, iron)
      b.box(.014, 1.624, .38, .864, .661, .196, iron)
      b.cylinder(1.65, y, z, .196, .178, 0xdd9a36, 'x', 8)
    }
  }
  if (mastered && elevated) {
    b.cylinder(1.09, y, 0, .234, .19, 0xe9ba64, 'x', 8)
    for (const side of [-.61, .61]) b.box(.02, 1.4, side, .86, .86, .15, 0xb57836, surface.steel)
  }
  const relief = stations[2]
  if (staffed && relief) operator(b, relief.x, relief.z, relief.second)
  return b
}

function veteranPennant() {
  const b = new Batch()
  b.box(-1.39, 1.06, -.92, .068, 2.13, .068, wood)
  b.box(-1.76, 1.81, -.92, .74, .53, .05, 0xe7b548)
  b.box(-1.99, 1.81, -.92, .095, .54, .06, iron)
  return b
}

function disabledMarker() {
  const b = new Batch()
  for (const sign of [-1, 1]) {
    b.beam([-.37, 1.4, sign * .23 - .21], [.37, 1.4, sign * .23 + .21], .21, 0xff5b35, .128, surface.lit)
  }
  return b
}

// Mute the lanterns with sooty hoods. A damaged post keeps one light,
// an abandoned one goes dark and retains its sagging, snow-covered canvas.
function damageMarker(abandoned: boolean) {
  const b = new Batch()
  for (const sign of abandoned ? [-1, 1] : [-1]) {
    b.box(0, 1.364, sign * 1.529, .295, .302, .296, 0x292625)
  }
  for (let i = 0; i < 4; i++) {
    const theta = -.84 - i * .47
    b.box(1.51 * Math.cos(theta), 1.023, 1.51 * Math.sin(theta),
      .72, .096, .56, i % 2 ? 0x5d4637 : 0x393131, 0, theta + 1.57, .08)
  }
  if (abandoned) {
    b.box(.03, .74, 0, 1.83, .76, .93, 0x303030, 0, .28)
    for (const sign of [-1, 1]) {
      b.box(.03, 1.168, sign * .38, 1.84, .127, .81, 0x797e7a, 0, .28, sign * .35)
      b.box(-.02, 1.23, sign * .285, 1.73, .075, .58, snow, surface.roof, .28, sign * .35)
    }
    b.beam([-.85, 1.02, -1.02], [1.01, 1.23, 1.13], .151, wood)
    b.beam([-.87, 1.13, 1.03], [.92, 1.25, -1.07], .132, wood)
  } else {
    b.box(.812, .941, -1.263, .36, .86, .115, 0xc07e32, 0, -.62)
    b.box(.812, 1.014, -1.263, .37, .168, .122, 0x403125, 0, -.62)
  }
  return b
}

// A wool cap and ochre scarf distinguish the visiting worker. The upper
// body pivots at the hips above fixed feet and a case beside the rail.
function worker() {
  const b = new Batch()
  const wool = 0x667065
  for (const side of [-1, 1]) {
    b.beam([.012, .54, side * .243], [.273, .331, side * .278], .207, wool)
    b.beam([.273, .331, side * .278], [.512, .222, side * .119], .183, wool)
    b.box(.506, .206, side * .122, .16, .183, .175, 0x482e1e)
  }
  b.cylinder(0, .308, 0, .222, .613, wool, 'y', 8, .288)
  b.cylinder(.025, .631, 0, .253, .147, 0xb68349, 'y', 8, .211)
  b.cylinder(.124, .786, 0, .16, .207, 0xbd946c, 'y', 8)
  b.cylinder(.088, .9, 0, .218, .194, 0x373f3d, 'y', 8, .16)
  b.box(.259, .849, 0, .177, .072, .294, 0x424440)
  b.box(.058, .99, 0, .242, .028, .179, snow)
  return b
}

function serviceCase() {
  const b = new Batch()
  for (const side of [-1, 1]) b.box(0, .249, .136 * side, .226, .494, .196, 0x322c27)
  b.cylinder(0, .69, 0, .324, .53, 0x525d57, 'y', 8, .243)
  b.box(.532, .656, 0, .42, .378, .607, 0x78492d, surface.timber)
  b.box(.532, .916, .305, .42, .56, .092, wood)
  b.box(.532, .858, 0, .376, .052, .53, iron)
  b.box(.51, .903, 0, .232, .051, .133, 0xf6ba67, surface.lit)
  return b
}

/** Prepare reusable post and squad geometry. Update from the committed run before scene caching. */
export function defenses(scene: Scene, yard: ShaderMaterial) {
  function prepare(batch: Batch, name: string) {
    const mesh = batch.createMesh(name, scene, yard)
    mesh.isPickable = false
    mesh.setEnabled(false)
    return mesh
  }
  const cargo = prepare(deliveredCases(), 'deliveredCases')
  const soldiers = infantry(scene)
  const styles = ([null, 'capacity', 'range', 'aa'] as const).flatMap(upgrade =>
    (upgrade ? [false, true] : [false]).map(mastered => ({
      upgrade, mastered, source: prepare(crew(upgrade, mastered), 'crew'),
    })))
  const warning = prepare(disabledMarker(), 'interrupted')
  const damaged = prepare(damageMarker(false), 'damaged')
  const abandoned = prepare(damageMarker(true), 'abandoned')
  const visitor = prepare(worker(), 'worker')
  const toolbox = prepare(serviceCase(), 'toolbox')
  const pennant = prepare(veteranPennant(), 'veteran')
  const rails = prepare(gallery(), 'gallery')
  const posts = positions.map(site => {
    const base = prepare(foundation(site), site.height ? 'deck' : 'outpost')
    function place(source: typeof warning) {
      const mesh = source.clone(site.id + '-' + source.name)
      mesh.unfreezeWorldMatrix()
      mesh.position.set(site.x, deckHeight(site), site.z)
      return mesh
    }
    const models = styles.filter(s => s.upgrade !== 'aa' || !site.height || site.id === 'tower')
      .map(({ upgrade, mastered, source }) => ({ upgrade, mastered, mesh: place(source) }))
    const workerMesh = place(visitor)
    const tools = place(toolbox)
    // Keep the worker in the same place when the crew changes orientation.
    tools.position.set(site.x - .89, deckHeight(site) + .21, site.z - 1.28)
    workerMesh.position.copyFrom(tools.position)
    workerMesh.position.y += .893
    return { site, base, models, stopped: place(warning), veteran: place(pennant),
      worn: place(damaged), unused: place(abandoned), workerMesh, tools,
      platform: site.id === 'tower' ? place(rails) : null }
  })
  function update(run: Run, dusk: number, reduced = false, winter?: number[]) {
    let changed = soldiers.update(run, dusk, reduced, winter)
    function visible(mesh: typeof cargo, enabled: boolean) {
      if (mesh.isEnabled() === enabled) return
      mesh.setEnabled(enabled)
      changed = true
    }
    visible(cargo, run.delivery === 'arrived')
    for (const { site, base, models, stopped, veteran, platform, worn, unused, workerMesh, tools } of posts) {
      const post = run.posts.find(p => p.id === site.id)
      const disabled = !!post && !post.lost && post.disabledUntil > run.tick
      visible(base, !!post)
      visible(stopped, disabled)
      visible(veteran, !!post?.veteran && !post.lost)
      visible(worn, !!post?.damaged && !post.lost)
      visible(unused, !!post?.lost)
      const time = post && post.repairedAt >= 0 ? (run.tick - post.repairedAt) / ticksPerSecond : -1
      const servicing = time >= 0 && time < 5 && !post?.damaged && !post?.lost
      visible(tools, servicing)
      visible(workerMesh, servicing)
      if (servicing) {
        const bend = reduced ? -.52 : -.46 - .27 * Math.sin(time * 5.2)
        if (workerMesh.rotation.z !== bend) {
          workerMesh.rotation.z = bend
          changed = true
        }
      }
      if (platform) visible(platform, post?.upgrade === 'aa')
      for (const { upgrade, mastered, mesh } of models) {
        const showCrew = post?.mastered && !(upgrade === 'capacity' && post.reliefUsed)
        const active = !!post && !post.lost && post.upgrade === upgrade && mastered === !!showCrew
        visible(mesh, active)
        if (!active) continue
        const elapsed = (run.tick - post.lastAction) / ticksPerSecond
        const kick = disabled || reduced ? 0 : .082 * Math.max(0, 1 - elapsed * 4)
        const height = deckHeight(site) - (disabled ? .63 : post.damaged ? .155 : 0)
        const yaw = upgrade === 'aa' ? sweep(site, run.tick, reduced) : post.facing
        if (mesh.rotation.y !== yaw || mesh.position.y !== height || mesh.rotation.z !== kick) {
          mesh.rotation.set(0, yaw, kick)
          mesh.position.y = height
          changed = true
        }
      }
    }
    return changed
  }
  return { update, ready: soldiers.ready }
}

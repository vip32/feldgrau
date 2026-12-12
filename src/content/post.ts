/** @file Shares placement heights for the manned rooftop decks and freestanding yard defenses. */

import type { Post } from '../simulation/run'
import type { positions } from './field'

type Site = typeof positions[number]
export const reserveHeight = 1.8

/** Return the standing surface in yard metres, clear of the ridge, tank lid or snow. */
export function deckHeight(site: Site) {
  return site.height ? site.height + (site.id === 'tower' ? .85 : .49) : .24
}

/** Return the vertical offset in metres between a crew's feet and its firing effect. */
export function firingHeight(upgrade: Post['upgrade']) {
  return upgrade === 'range' ? 1.52 : 1.33
}

/** Return the centre of a post's firing effect in world coordinates, including its upgrade height. */
export function postOrigin(site: Site, upgrade: Post['upgrade']) {
  return { x: site.x, y: deckHeight(site) + firingHeight(upgrade), z: site.z }
}

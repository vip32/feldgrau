import { sites, type Site } from '../content/yard'

// Selection is independent of model geometry, text and camera position.
export function adjacentSite(selected: Site | null, direction: 1 | -1): Site {
  const index = selected ? sites.indexOf(selected) : direction === 1 ? -1 : 0
  return sites[(index + direction + sites.length) % sites.length]
}

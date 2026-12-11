/** @file Defines how building selection moves through the yard independently of the camera. */

import { sites, type Site } from '../content/yard'

/**
 * Return the next (1) or previous (-1) site in content order, wrapping at either end.
 * With no selection, moving forward picks the first site and moving back picks the last.
 */
export function adjacentSite(selected: Site | null, direction: 1 | -1): Site {
  const index = selected ? sites.indexOf(selected) : direction === 1 ? -1 : 0
  return sites[(index + direction + sites.length) % sites.length]
}

/** @file Original cut-paper profiles for the stand, index and first-sighting notices. */

import type { ArchiveId } from '../content/archive'

// All stamps share a 96 × 52 plate. The host supplies the ink colour and accessible label.
const wheel = 'm-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0m5 0a2 2 0 1 1 4 0a2 2 0 1 1-4 0'
const coat = 'M13 48l4-15 17-8 2-4 6 3 12-1 6 3 14 5 8 17zM36 29l8 13-9-8-4-7zm18 1-7 12 1-8 8-7z'
const head = 'M34 14v4l6 8 11 1 5-6 4-1-4-6v-4z'
const wing = 'M46 7q3-9 6 0l1 11 39 5 2 6-41-2-2 14 13 3 1 4-15-1-2 4-2-4-15 1 1-5 13-2-2-14-41 2 2-6 39-5z'

const profiles: Record<ArchiveId, string> = {
  roof: coat + head + 'M28 17l3-10 5-4 14-1 8 5 1 4 8 3-10 2-11-3-7 4zM7 48h79v3H7z',
  outpost: coat + head + 'M29 15l4-10 12-4 11 3 5 7 6 3H51l-9 3-11 5zM22 30l-7-2-5 11 6 3z',
  tower: coat + head + 'M32 17l2-11 5-4h14l4 4 1 6 8 2v2l-15-2-6 2-9 7zM11 45h74v3H11zM15 39h3v12h-3zm61 0h3v12h-3z',
  line: coat + head + 'M33 18l-3-5 2-8 5-2h18l4 4v7H43l-4 7zM24 28l-5-3-6 4-5 11 7 1z',
  runner: coat + 'M24 28l7-17 8-8 12-1 10 5 5 10-7-4-9 2-5 7 5 6-11 1zM48 18l12-3 3 5-3 1-3 6h-6l-4-5z',
  guard: coat + head + 'M29 17V8l3-6 20-1 8 4 2 8-16 2-6 6zM10 40V24q0-9 8-9h9l5 8-8 7-5 12zm3-17 4-5 4 2 1 5-3 4-4-1z',
  truck: 'M4 35V13l4-5h43l4 5v18h3V16h15l6 12 10 2 2 9H4zm59-16v8h12l-4-8zM21 41'+wheel+'M39 41'+wheel+'M75 41'+wheel,
  reserve: 'M5 38V28l12-2 9-11h29l8 10 21 3 6 10zM27 19l-5 6h15v-6zm14 0v6h16l-5-6zM20 40'+wheel+'M73 40'+wheel,
  car: 'M5 38l4-10 9-1 6-10h31l11 9 21 3 4 9zM28 20l-5 7h15v-7zm14 0v7h18l-8-7zM20 40'+wheel+'M74 40'+wheel+'M32 17V2l20 4-18 5v6z',
  tank: 'M7 30l10-9h9l7-10h4V8h14v3h8l6 5h29v4H66l12 2 10 8zm-1 2h82l-9 13H16zm14 4 3 6h49l3-6z',
  stuka: wing,
  flight: wing + 'M27 14l3-4 3 4 1 19h-7zm36 0 3-4 3 4v19h-7zM31 38h4v12h-4zm30 0h4v12h-4z',
}

/** Print the role as anonymous artwork, including the two aircraft in each flight. */
export function archiveStamp(id: ArchiveId) {
  const shape = '<path fill-rule="evenodd" d="' + profiles[id] + '"/>'
  const art = id === 'flight' || id === 'stuka'
    ? '<g transform="translate(0 3) scale(.64)">' + shape + '</g><g transform="translate(48 23) scale(.49)">' + shape + '</g>'
    : shape
  return '<svg viewBox="0 0 96 52" fill="currentColor" aria-hidden="true" focusable="false">' + art + '</svg>'
}

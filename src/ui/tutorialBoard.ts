/** @file Original overhead field drawings shared by the projector and the practice table. */

type Coordinates = Record<string, readonly [number, number]>
export type Board = { svg: string, pins: Coordinates, targets: Coordinates }

/** Position an HTML button in percentages on the same 900 by 410 sheet as the artwork. */
export function pin(x: number, y: number): readonly [number, number] {
  return [x / 9, y / 4.1]
}

/** Keep an authored group mounted and show it only at the given film beats and exercise steps. */
export function layer(content: string, beats: number[], steps: string[]): string {
  const selector = [...beats.map(n => `[data-beat="${n}"]`), ...steps.map(name => `[data-step="${name}"]`)]
  const id = [...beats, ...steps].join(' ')
  return `<style>.tutorial-map:is(${selector.join(',')}) .tm-layer[data-scenes="${id}"]{display:inline}</style>
    <g class="tm-layer" data-scenes="${id}" display="none">${content}</g>`
}

/** Move from an offset in drawing units to the final pose using the current beat's progress. */
export function move(content: string, dx: number, dy: number): string {
  return `<g class="tm-move" style="--dx:${dx}px;--dy:${dy}px">${content}</g>`
}

const ink = '#101c1b'
const paper = '#fff2ce'
const brass = '#ffd06e'
const red = '#ff8064'

const definitions = `<defs>
  <radialGradient id="tm-field" cx=".49" cy=".45" r=".65">
    <stop stop-color="#324d42"/><stop offset=".7" stop-color="#1b362f"/><stop offset="1" stop-color="#0d201e"/>
  </radialGradient>
  <pattern id="tm-grid" width="100" height="100" patternUnits="userSpaceOnUse" y="5">
    <path d="M25 0V100M50 0V100M75 0V100M0 25H100M0 50H100M0 75H100" stroke="#adcdac" opacity=".1"/>
    <path d="M0 100V0H100" fill="none" stroke="#aad0b6" stroke-width="2" opacity=".26"/>
    <path d="M0 5V0H5M95 0H100V5M0 95V100H5M95 100H100V95" fill="none" stroke="#c3dac2" stroke-width="2" opacity=".56"/>
  </pattern>
  <pattern id="tm-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
    <path d="M0 0V7" stroke="${paper}" stroke-width="3" opacity=".55"/>
  </pattern>
  <marker id="tm-arrow" markerWidth="7" markerHeight="7" refX="5.6" refY="3.5" orient="auto">
    <path d="M0 0L6 3.5 0 7 1.5 3.5Z" fill="${red}" stroke="#422621" stroke-width=".25"/>
  </marker>
  <g id="tm-grove" stroke="#adc2a4" stroke-width="1.5" fill="#192d24">
    <path d="M-23 4l6-14 6 14h-6v4M-11 0l8-20 8 20h-8v7M4 13l6-15 6 15h-6v4M10-7l5-12 5 12h-5v4"/>
  </g>
  <g id="tm-block" fill="#1d302d" stroke="#c6c3a0" stroke-width="2">
    <path d="M-34-19H31V22H8V11H-34Z"/>
    <path d="M-34-19L-22-4H19L31-19M-34 11L-22-4M19-4L31 11M-17-19V-4M-7 11V-4" fill="none" stroke-width="1"/>
    <path d="M-21 17H-6V27H-21ZM-50-14H-41V9H-50ZM36-4H46V22H36Z"/>
  </g>
</defs>`

// One continuous engraved contour, repeated at slightly different intervals on each hill.
function terrain(x: number, y: number, angle: number) {
  const contour = 'M-163-23C-152-74-117-61-73-67S-28-102 21-91 51-53 118-47 196 8 143 37 69 39 36 75-33 86-47 63-76 24-128 24-168-3-163-23Z'
  const lines = [.35, .48, .63, .76, .9, 1, 1.2, 1.43, 1.57, 1.72]
  return `<g transform="translate(${x} ${y}) rotate(${angle})" fill="none" stroke="#d7cc90" opacity=".18">
    ${lines.map((scale, i) => `<path d="${contour}" transform="scale(${scale})" stroke-width="${i % 5 === 0 ? 2 : 1}" vector-effect="non-scaling-stroke"/>`).join('')}
  </g>`
}

const compass = `<g transform="translate(60 58)" fill="none" stroke="${paper}" opacity=".79">
  <circle r="23"/><circle r="28" stroke-width="3" stroke-dasharray="1 4.5"/>
  <path d="M-33 0H33M0-34V34"/><path d="M0-35L9 16 0 9-9 16Z" fill="${ink}"/>
  <path d="M0-35V9L-9 16Z" fill="${paper}"/>
</g>`

const survey = `<rect width="900" height="410" fill="url(#tm-field)"/>
  ${terrain(34, 300, -24)}${terrain(456, -20, -8)}${terrain(816, 333, 26)}
  <g opacity=".38">
    <use href="#tm-grove" x="85" y="301"/><use href="#tm-grove" x="129" y="315"/>
    <use href="#tm-grove" x="68" y="341"/><use href="#tm-grove" x="103" y="353"/>
    <use href="#tm-grove" x="715" y="55"/><use href="#tm-grove" x="761" y="70"/>
    <use href="#tm-block" transform="translate(803 309) rotate(25)"/>
    <use href="#tm-block" transform="translate(798 368) rotate(25) scale(.71)"/>
    <use href="#tm-block" transform="translate(248 51) rotate(-17) scale(.8)"/>
  </g>
  <rect width="900" height="410" fill="url(#tm-grid)"/>${compass}`

const frame = `<g fill="none" stroke="${paper}" opacity=".55">
  <path d="M0 3H900M0 407H900M3 0V410M897 0V410" stroke-dasharray="1 9" stroke-width="6"/>
  <path d="M0 6H900M0 404H900M6 0V410M894 0V410" stroke-dasharray="1 49" stroke-width="12"/>
  <path d="M14 30V14H30M870 14H886V30M14 380V396H30M870 396H886V380" stroke-width="2"/>
</g>`

/** Assemble trusted local drawing fragments for the one mounted board. The host supplies its text alternative. */
export function board(content: string, pins: Coordinates, targets: Coordinates = {}): Board {
  return {
    svg: `<svg viewBox="0 0 900 410" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linejoin="round">
      ${definitions}${survey}${content}${frame}</svg>`,
    pins, targets,
  }
}

/** Draw a double-edged road along a local SVG path. */
export function road(d: string): string {
  return `<g fill="none" stroke-linecap="round">
    <path d="${d}" stroke="${ink}" stroke-width="66"/>
    <path d="${d}" stroke="#baaf89" stroke-width="60"/>
    <path d="${d}" stroke="#3b4839" stroke-width="56"/>
    <path d="${d}" stroke="#59604a" stroke-width="47"/>
    <path d="${d}" stroke="#e5d5a5" stroke-dasharray="14 12" stroke-width="2" opacity=".65"/>
  </g>`
}

/** Mark an incoming route with a red dashed arrow following an SVG path. */
export function route(d: string): string {
  return `<g fill="none" stroke-dasharray="18 8"><path d="${d}" stroke="#48291f" stroke-width="10"/>
    <path d="${d}" stroke="${red}" stroke-width="6" marker-end="url(#tm-arrow)"/></g>`
}

/** Place a neutral defended pennant in a double diamond. */
export function objective(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})" stroke="${paper}">
    <path d="M0-60L60 0 0 60-60 0Z" fill="${ink}" stroke-width="2"/>
    <path d="M0-52L52 0 0 52-52 0Z" fill="#3c634e" stroke-width="4"/>
    <path d="M-12 24V-23M-21 24H-3" stroke-width="4"/>
    <path d="M-10-20Q-2-26 8-20T26-20V1Q18 7 8 1T-10 1Z" fill="${paper}"/>
  </g>`
}

/** Show an unoccupied site or a fortified machine-gun position. Bearing is clockwise in degrees. */
export function post(x: number, y: number, number: number, staffed = true, angle = -135): string {
  const defense = `<g transform="rotate(${angle})">
    <circle r="41" fill="#4a5542" stroke="${ink}" stroke-width="13"/>
    <circle r="41" fill="none" stroke="${paper}" stroke-width="9" stroke-dasharray="18 5.42"/>
    <path d="M15-8H39V-4H65V4H39V8H15Z" fill="${paper}" stroke="${ink}" stroke-width="3"/>
    <path d="M24-7L43-22M24 7L43 22" fill="none" stroke="${paper}" stroke-width="4"/>
    <circle cx="-24" cy="-19" r="8" fill="${paper}" stroke="${ink}" stroke-width="3"/>
    <circle cx="-24" cy="19" r="8" fill="${paper}" stroke="${ink}" stroke-width="3"/>
  </g>`
  return `<g transform="translate(${x} ${y})">
    ${staffed ? defense : `<circle r="41" stroke="${brass}" stroke-width="3" stroke-dasharray="14 8" fill="${ink}" fill-opacity=".72"/>
      <path d="M-45-28V-45H-28M28-45H45V-28M-45 28V45H-28M28 45H45V28" stroke="${brass}" stroke-width="3" fill="none"/>`}
    <circle r="24" fill="${ink}" stroke="${staffed ? paper : brass}" stroke-width="2"/>
    <text class="tm-number" text-anchor="middle" y="11" fill="${staffed ? paper : brass}">${number}</text>
  </g>`
}

/** Show the limit of reach in drawing units, before checking obstacles. */
export function range(x: number, y: number, r: number): string {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${brass}" fill-opacity=".06" stroke="${brass}" stroke-width="3" stroke-dasharray="13 8"/>`
}

/** Place a hatched 94-unit wall at the given clockwise angle in degrees. */
export function wall(x: number, y: number, angle = 0): string {
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <path d="M-50 13H47V-10H57V23H-50Z" fill="${ink}" opacity=".8"/>
    <rect x="-47" y="-10" width="94" height="20" fill="#473e31" stroke="${paper}" stroke-width="3"/>
    <rect x="-46" y="-9" width="92" height="18" fill="url(#tm-hatch)"/>
    <path d="M-47-15V15M47-15V15" stroke="${paper}" stroke-width="5"/>
  </g>`
}

/** Point out a selected symbol or area with a segmented brass ring. */
export function ring(x: number, y: number, r: number): string {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${brass}" stroke-width="5" stroke-dasharray="20 5"/>`
}

/** Mark a stopped sightline or a failed action with a high-contrast cross. */
export function cross(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})">
    <circle r="18" fill="${ink}" stroke="${red}" stroke-width="3"/>
    <path d="M-9-9L9 9M-9 9L9-9" stroke="${red}" stroke-width="6"/>
  </g>`
}

/** Draw a ground tracer and its point of impact, also legible at rest. */
export function shot(x1: number, y1: number, x2: number, y2: number): string {
  return `<g fill="none" stroke="#fffac4">
    <path d="M${x1} ${y1}L${x2} ${y2}" stroke="#ffb02e" stroke-width="12" opacity=".38"/>
    <path d="M${x1} ${y1}L${x2} ${y2}" stroke-width="4"/>
    <path transform="translate(${x2} ${y2})" d="M0-25V25M-25 0H25M-14-14L14 14M14-14L-14 14" stroke-width="4"/>
  </g>`
}

// Five padded shoulders, helmet rims and rifles seen from above.
const squad = [[19, 0], [-4, -14], [-4, 14], [-30, -23], [-30, 23]].map(([x, y]) =>
  `<g transform="translate(${x} ${y})">
    <path d="M-8-7L-14-10M-8 7L-14 10" stroke-width="5"/>
    <path d="M-8-10L2-11 9-5V7L1 11-8 10-12 0Z" fill="currentColor"/>
    <path d="M-4-8L13-6 21 3" fill="none" stroke-width="4"/>
    <path d="M1-7L14-5 20 2" stroke="var(--tm-edge)" stroke-width="1.5" fill="none"/>
    <circle r="7" stroke-width="2" fill="var(--tm-shade)"/>
    <path d="M-5-2Q1-9 5-2" stroke="var(--tm-edge)" stroke-width="2" fill="none"/>
  </g>`).join('')

const wheels = `<path d="M-38-22H-25V22H-38ZM21-22H35V22H21Z" stroke-width="6" fill="${ink}"/>`
const silhouettes = {
  squad,
  truck: `${wheels}
    <rect x="-48" y="-22" width="56" height="44" rx="3"/>
    <path d="M-44-13H5V13H-44Z" fill="var(--tm-shade)" stroke-width="1"/>
    <path d="M-38-20V20M-25-20V20M-12-20V20M1-20V20" stroke-width="2" stroke="var(--tm-edge)"/>
    <path d="M9-21H28V-15H44V15H28V21H9Z"/>
    <path d="M20-15H27V15H20ZM41-10V10" fill="var(--tm-shade)"/>
    <path d="M12-16V16M31-10H38" stroke="var(--tm-edge)" stroke-width="2"/>
    <path d="M-24-11V11" stroke-width="3" stroke="currentColor"/>`,
  car: `${wheels}
    <path d="M-41-14L-25-20 21-19 41-13V13L21 19-25 20-41 14Z"/>
    <path d="M-28-11L-15-16 13-15 21-10V10L13 15-15 16-28 11Z" fill="var(--tm-shade)"/>
    <rect x="-17" y="-12" width="26" height="24" rx="3"/>
    <path d="M-38-8V8M-10-10H4M24-11L36-8" stroke="var(--tm-edge)" stroke-width="2"/>
    <path d="M-2 0L-16-33H3L-10-22Z" fill="var(--tm-edge)" stroke-width="2"/>`,
  tank: `<rect x="-45" y="-29" width="84" height="58" rx="7" fill="var(--tm-shade)"/>
    <path d="M-41-22H36M-41 22H36" stroke-dasharray="3 4" stroke="currentColor" stroke-width="9"/>
    <path d="M-38-19H25L37-12V12L25 19H-38Z"/>
    <path d="M-31-13V13M-25-13V13M-19-13V13" stroke="var(--tm-shade)" stroke-width="3"/>
    <path d="M-15-11L-5-17H9L21-9V9L9 17H-5L-15 11Z" fill="var(--tm-shade)"/>
    <circle r="9"/><path d="M14-5H28V-3H57V3H28V5H14Z" fill="var(--tm-edge)"/>
    <path d="M-4-5Q0-8 5-4M-31-17H-16" fill="none" stroke="var(--tm-edge)" stroke-width="2"/>`,
  plane: `<path d="M-49-2L-46-19-39-22-31-5-9-8-11-55-1-60 12-55 23-10 42-7 50 0 42 7 23 10 12 55-1 60-11 55-9 8-31 5-39 22-46 19-49 2Z"/>
    <path d="M-7-51L-4-14M-7 51L-4 14M-9-9H21M-9 9H21M45-21V21" fill="none"/>
    <path d="M-46 0H-19M10-52L17-14M10 52L17 14" stroke="var(--tm-edge)" fill="none"/>
    <path d="M-10 0Q-5-10 15-6T15 6Q-5 10-10 0Z" fill="var(--tm-shade)"/>
    <path d="M2-6V6M12-6V6" stroke="var(--tm-edge)" stroke-width="2"/>`,
}

/** Place a unit facing east, with optional clockwise rotation in degrees, scale and friendly ivory ink. */
export function unit(kind: keyof typeof silhouettes, x: number, y: number, angle = 0, scale = 1, friendly = false): string {
  const palette = friendly ? '--tm-edge:#fff8ce;--tm-shade:#57695c' : '--tm-edge:#ffe7bd;--tm-shade:#913d32'
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"
    style="${palette}" color="${friendly ? paper : red}" stroke="${ink}" stroke-width="3" fill="currentColor">
    ${silhouettes[kind]}</g>`
}

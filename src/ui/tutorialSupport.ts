/** @file Overhead lessons showing a supply run, a capture in progress and two crews under fire. */

import { de } from '../content/de'
import { armorLabel } from '../content/tutorialSupport'
import { board, cross, layer, move, objective, pin, post, ring, road, route, shot, unit } from './tutorialBoard'
import { icon } from './icons'

// The hand follows the film clock. Holding a beat or entering practice freezes it.
function timer(x: number, y: number) {
  return `<g transform="translate(${x} ${y})" stroke="#fff2ce" fill="#121e1d">
    <circle r="39" stroke-width="4"/>
    <circle r="33" stroke-dasharray="3 14.28" stroke-width="6" fill="none"/>
    <path d="M0-24V0L15 10" style="transform:rotate(calc(var(--progress,1) * 360deg))" stroke-width="5" fill="none"/>
    <circle r="4" fill="#ffd06e"/>
  </g>`
}

function balance(x: number, y: number, kind: 'coins' | 'command', amount: number) {
  return `<g transform="translate(${x} ${y})" color="#ffd06e">
    <path d="M-98-39H98V39H-98Z" stroke="#d3bc89" stroke-width="3" fill="#121e1d"/>
    <svg x="-83" y="-25" width="50" height="50">${icon(kind)}</svg>
    <text class="tm-number" x="30" y="12" text-anchor="middle" fill="#fff2ce">${amount} ${kind === 'coins' ? de.currency : de.pointUnit}</text>
  </g>`
}

function crate(x: number, y: number) {
  return `<g transform="translate(${x} ${y})" stroke="#fff2ce" stroke-width="3">
    <rect x="-24" y="-21" width="48" height="42" fill="#73532a"/>
    <path d="M-20-17L20 17M-20 17L20-17M-17-20V20M17-20V20"/>
  </g>`
}

const parked = unit('truck', 202, 222, 0, 1.4, true) + crate(178, 222)
const cash = balance(231, 88, 'coins', 150)
const point = balance(671, 322, 'command', 1)
const waiting = ['start', 'orders', 'spent']

export const supplyBoard = board(
  road('M-42 222H216C363 222 385 112 555 112H790')
  + objective(790, 112)
  + layer(move(cash, 0, -48), [0], [])
  + layer(cash, [1, 2], waiting)
  + layer(move(parked, -195, 0), [1], [])
  + layer(parked, [2], waiting)
  + layer('<path d="M540 89L565 112 540 135M578 89L603 112 578 135" fill="none" stroke="#fff2ce" stroke-width="8"/>', [1, 2], waiting)
  + layer(timer(441, 268), [1, 2], [...waiting, 'transit'])
  + layer(move(point, 100, 0), [2], [])
  + layer(point, [], ['start', 'orders', 'transit', 'delivered'])
  + layer(balance(671, 322, 'command', 0) + cross(612, 322), [], ['spent'])
  + layer(balance(231, 88, 'coins', 0) + unit('truck', 493, 118, -9, 1.4, true) + crate(469, 122), [], ['transit'])
  + layer(balance(231, 88, 'coins', 350) + unit('truck', 647, 112, 0, 1.4, true)
    + crate(620, 201) + crate(680, 201) + ring(790, 112, 71), [], ['delivered']),
  {},
)

const column = unit('car', 185, 286, 0, 1.2) + unit('squad', 346, 278, -14)
  + `<path d="M239 286L301 280" stroke="#ffca79" stroke-width="6" stroke-dasharray="12 6"/>`
const dismount = unit('squad', 347, 136, 12)
const tank = unit('tank', 646, 206, 0, 1.2)
const missed = ['unloading', 'marching', 'escorting']
const answers = ['start', ...missed, 'stopped']

// The ring grows on the third beat and advances further after a mistaken identification.
function capture(portion: number) {
  return `<g transform="translate(646 206) rotate(-90)" fill="none">
    <circle r="77" stroke="#161d19" stroke-width="16"/>
    <circle r="77" stroke="#fff2ce" stroke-dasharray="2 8" stroke-width="6"/>
    <circle r="77" pathLength="100" stroke="#ff8064" stroke-width="11" stroke-dasharray="100 100"
      style="stroke-dashoffset:calc(100px - ${portion}px * var(--progress,1))"/>
  </g>`
}

export const threatsBoard = board(
  road('M-30 126H295C418 126 440 206 534 206H796')
  + road('M-30 286H295C418 286 440 206 534 206H796')
  + '<path d="M451 178Q492 206 534 206" stroke="#59604a" stroke-width="42" stroke-linecap="round" fill="none"/>'
  + objective(796, 206)
  + post(507, 76, 1, true, 43)
  + `<text class="tm-print" x="409" y="85" fill="#ffd06e">${armorLabel}</text>`
  + layer(move(dismount, -153, -10), [0], [])
  + layer(dismount, [1, 2], answers)
  + unit('truck', 185, 126, 0, 1.2)
  + layer(move(column, -195, 0), [1], [])
  + layer(column, [2], answers)
  + layer(tank + capture(55), [2], ['start'])
  + layer('<path d="M185 99V51M347 99V51M185 315V358M646 286V333" stroke="#fff2ce" stroke-width="3"/>', [], ['start'])
  + layer(tank + capture(90), [], missed)
  + layer(cross(185, 126), [], ['unloading'])
  + layer(cross(347, 136), [], ['marching'])
  + layer(cross(185, 286), [], ['escorting'])
  + layer(`<g opacity=".45">${tank}</g>` + shot(554, 120, 646, 206) + cross(646, 206) + ring(796, 206, 71), [], ['stopped']),
  { truck: pin(185, 51), infantry: pin(347, 51), car: pin(185, 358), tank: pin(646, 333) },
  { truck: pin(185,118), infantry: pin(347,128), car: pin(185,294), tank: pin(646,206) },
)

const crews = post(266, 258, 1, true, -90) + post(634, 258, 2, true, -90)
const warning = `<g transform="translate(532 258)">
  <path d="M0-47L44 34H-44Z" fill="#ffd06e" stroke="#101c1b" stroke-width="5"/>
  <path d="M0-20V7M0 14V23" stroke="#101c1b" stroke-width="10"/>
</g>`
const damaged = ['start', 'inspect', 'ready', 'slowed']

// The ticks below each post represent shots over the same span of time.
function tempo(x: number, slow: boolean) {
  return `<g transform="translate(${x} 353)">
    <rect x="-96" y="-24" width="192" height="48" fill="#121e1d" stroke="#d3bc89" stroke-width="2"/>
    <path d="M-82 0H82" stroke="#ffd06e" stroke-width="24" stroke-dasharray="${slow ? '12 26' : '12 13'}"/>
  </g>`
}

const ready = (x: number) => tempo(x, false) + shot(x, 191, x, 96)
export const repairBoard = board(
  road('M-28 160C83 160 110 96 266 96H634C790 96 817 160 928 160')
  + unit('squad', 266, 96, 90, 1.2)
  + unit('squad', 634, 96, 90, 1.2)
  + layer(move(route('M266 141V193') + route('M634 141V193'), 0, -45), [0], [])
  + layer(`<text class="tm-number" x="450" y="183" fill="#ffb28e" text-anchor="middle">${de.pressure}</text>`, [0], [])
  + layer(timer(368, 258), [1], [])
  + layer(warning, [1, 2], damaged)
  + layer(move(shot(266, 191, 266, 96), 0, 30) + tempo(266, false), [2], [])
  + layer(ready(266), [], [...damaged, 'restored'])
  + layer(tempo(634, true), [2], damaged)
  + layer(ring(266, 258, 58), [], ['ready'])
  + layer(ring(634, 258, 58), [], ['slowed', 'restored'])
  + layer(ready(634), [], ['restored'])
  + crews,
  { recovering: pin(266, 258), damaged: pin(634, 258) },
)

/** @file Overhead field drawings for the warning, Stuka lead and reserve exercises. */

import { de } from '../content/de'
import { basicPost } from '../content/tutorialTactics'
import { board, cross, layer, move, pin, post, range, ring, road, route, shot, unit } from './tutorialBoard'
import './tutorialTactics.css'

const paper = '#fff2ce'
const brass = '#ffd06e'
const red = '#ff9279'

function tag(x: number, y: number, width: number, label: string, color = paper) {
  return `<g transform="translate(${x} ${y})" class="tm-print" fill="${color}">
    <rect x="${-width / 2}" y="-22" width="${width}" height="44" stroke="${color}" stroke-width="2" fill="#121e1d"/>
    <text text-anchor="middle" y="9">${label}</text>
  </g>`
}

function blast(x: number, y: number) {
  return `<g class="tm-blast" transform="translate(${x} ${y})" stroke="#38251a" stroke-width="3">
    <path d="M-55-8L-26-16-38-44-11-28 5-57 14-30 47-42 32-13 57 4 24 11 31 45 4 26-21 51-22 21-53 28-31 6Z" fill="#ffae49"/>
    <path d="M-29-7L-12-10-9-26 5-14 24-21 17-3 32 9 10 11 2 32-9 12-29 17-17 1Z" fill="${paper}"/>
  </g>`
}

// Two marked crews. The first converts to AA during the warning, giving up its ground shot.
const warning = ['start', 'select', 'locked', 'role']
const aircraft = unit('plane', 265, 70, 90) + unit('plane', 635, 70, 90)

function threatened(x: number) {
  return `<g transform="translate(${x} 201)" stroke="${red}" stroke-width="6" fill="none">
    <path d="M-20-62H-62V-20M20-62H62V-20M-20 62H-62V20M20 62H62V20"/>
    <path d="M0-94V-61M-10-73L0-61 10-73"/>
  </g>`
}

const shield = `<path d="M265 137L332 153V212Q332 244 265 270Q198 244 198 212V153Z"
  fill="#274737" stroke="${brass}" stroke-width="6"/>`
const gun = shield + post(265, 201, 1, true, -90)
  + '<path d="M255 165V132M275 165V132" stroke="#fff2ce" stroke-width="6"/>'

export const airDefenseBoard = board(
  road('M-28 303H928')
  + route('M52 303H327')
  + unit('squad', 401, 303) + unit('squad', 500, 303)
  + layer(move(aircraft, 0, -117), [0], [])
  + layer(aircraft, [1, 2], [...warning, 'covered', 'short', 'long'])
  + layer(tag(450, 64, 190, de.alert, red), [0, 1, 2], [...warning, 'covered'])
  + layer(threatened(265), [1, 2], warning)
  + layer(threatened(635), [1, 2], [...warning, 'covered'])
  + layer(shot(265, 201, 401, 303) + post(265, 201, 1, true, 37), [0, 1, 2], warning)
  + layer(shot(635, 201, 500, 303), [0, 1, 2], [...warning, 'covered'])
  + post(635, 201, 2, true, 143)
  + layer(move(tag(265, 365, 190, basicPost) + tag(635, 365, 190, de.capacity), 0, 48), [2], warning)
  + layer(ring(265, 201, 54), [], ['role'])
  + layer(cross(683, 157), [], ['locked'])
  + layer(gun + tag(265, 365, 190, de.covered, brass) + tag(635, 365, 190, de.exposed + ' 6 ' + de.seconds, red), [], ['covered'])
  + layer(`<rect width="900" height="410" fill="#081215" opacity=".35"/>` + tag(450, 64, 190, de.lightsOut), [], ['short'])
  + layer(shot(265, 138, 265, 70) + gun + tag(265, 365, 190, de.intercepted, brass)
    + blast(635, 131) + cross(677, 232), [], ['short', 'long'])
  + layer(tag(635, 365, 190, de.exposed + ' 2 ' + de.seconds, brass), [], ['short'])
  + layer(tag(635, 365, 190, de.exposed + ' 6 ' + de.seconds, red), [], ['long']),
  { post: pin(265, 201), rapid: pin(635, 201) },
)

// Top and bottom rows each offer a current and forecast button. Both choose the fixed diamond.
function forecast(y: number) {
  return `<g transform="translate(320 ${y})" fill="none" stroke-width="5">
    <circle r="35" stroke="${red}"/>
    <path d="M37 0H154" stroke="${brass}" stroke-dasharray="10 7"/>
    <path d="M180-23L203 0 180 23 157 0Z" fill="#18251e" stroke="${brass}"/>
  </g>`
}

function sight(y: number) {
  return ring(500, y, 55) + `<path d="M428 ${y}h34m76 0h34M500 ${y - 70}v32m0 76v32" stroke="${brass}" stroke-width="5"/>`
}

const squad = (x: number, y: number) => unit('squad', x, y, 0, .74)
const tank = (x: number) => unit('tank', x, 136, 0, .6)
const wings = (x: number) => squad(x - 64, 136) + squad(x + 64, 136)
const column = wings(320) + tank(320) + squad(320, 274)
const pair = unit('plane', 115, 177, 0, .85, true) + unit('plane', 174, 231, 0, .85, true)
const preview = ['start', 'aimCluster', 'aimSingle']

// The two drops converge on a single point. At rest the paths and midway bomb silhouettes remain visible.
function drop(y: number, x: number, fromY: number, second = false) {
  const angle = Math.atan2(y - fromY, 500 - x) * 180 / Math.PI
  return `<path d="M${x} ${fromY}L500 ${y}" stroke="${paper}" stroke-width="3" stroke-dasharray="7 6"/>
    <g class="tm-drop${second ? ' tm-late' : ''}" style="--dx:${x - 500}px;--dy:${fromY - y}px">
      <g transform="translate(500 ${y}) rotate(${angle})" stroke="#172520" stroke-width="3">
        <path d="M-17-10L-6-4Q17-12 21 0Q17 12-6 4L-17 10Z" fill="${brass}"/>
        <path d="M-16 0H-42" stroke="${paper}"/>
      </g>
    </g>`
}

function pass(y: number) {
  const high = y === 136
  const firstY = high ? 62 : 135
  const secondY = high ? 205 : 348
  return sight(y) + tag(500, high ? 37 : 373, 110, '2 ' + de.seconds, brass)
    + `<g class="tm-pass">
      ${move(unit('plane', 655, firstY, high ? -12 : -4, .85, true), -540, 177 - firstY)}
      ${move(unit('plane', 620, secondY, high ? -4 : 15, .85, true), -446, 231 - secondY)}
    </g>`
    // Release after 0.5 and 0.85 seconds of the two-second flight.
    + drop(y, 250, 177 + (firstY - 177) * .25) + drop(y, 364, 231 + (secondY - 231) * .425, true)
    + `<g class="tm-impact">${blast(500, y)}</g>`
}

const survivor = `<g class="tm-survivor">
  ${tank(770)}
  <g class="tm-impact">${tag(792, 212, 110, '3 ' + de.seconds)}${cross(731, 212)}</g>
</g>`

export const strikeBoard = board(
  road('M-40 136H940M-40 274H940')
  + layer(move(pair, -198, 0), [0], [])
  + layer(pair, [1, 2], preview)
  + layer(move(column, -105, 0), [1], [])
  + layer(column, [2], preview)
  + layer(forecast(136) + forecast(274) + tag(658, 205, 110, '+2 ' + de.seconds, brass), [2], preview)
  + layer(`<path d="M320 45V102M320 308V365" stroke="${red}" stroke-width="4"/>
    <path d="M500 45V112M500 298V365" stroke="${brass}" stroke-width="4"/>`, [], ['aimCluster', 'aimSingle'])
  + layer(sight(136), [], ['aimCluster'])
  + layer(sight(274), [], ['aimSingle'])
  + layer(`<g class="tm-single">${squad(370, 274)}</g>
    <g class="tm-stopped">${shot(790, 345, 370, 274)}${cross(370, 274)}</g>`, [], ['hit', 'miss'])
  + layer(`<g class="tm-advance"><g class="tm-stricken">${wings(500)}</g>${survivor}</g>` + pass(136), [], ['hit'])
  + layer(`<g class="tm-advance">${wings(500)}${tank(500)}</g>` + pass(274), [], ['miss'])
  + layer(shot(790, 345, 320, 274), [2], preview)
  + post(790, 345, 1, true, -171),
  {
    currentCluster: pin(320, 45), projectedCluster: pin(500, 45),
    currentSingle: pin(320, 365), projectedSingle: pin(500, 365),
  },
  {
    currentCluster: pin(320, 136), projectedCluster: pin(500, 136),
    currentSingle: pin(320, 274), projectedSingle: pin(500, 274),
  },
)

// The lower site keeps its crew. Only the mobile gun crosses to the upper road.
function car(x: number, y: number, angle: number) {
  return unit('car', x, y, angle, 1.14, true)
    + `<text class="tm-number" x="${x}" y="${y + 11}" text-anchor="middle" fill="#101c1b">${de.reserveBadge}</text>`
}

function cadence(double: boolean) {
  return `<g transform="translate(662 224)">
    <rect width="180" height="56" fill="#121e1d" stroke="${paper}" stroke-width="2"/>
    <path d="M15 28H126" stroke="${brass}" stroke-width="26" stroke-dasharray="${double ? '10 9' : '10 28'}"/>
    <text class="tm-print" x="137" y="38" fill="${paper}">${double ? '×2' : '×1'}</text>
  </g>`
}

const parked = ['start', 'sites', 'target']
const arrived = ['arrived', 'orders', 'boosted']
const gap = unit('squad', 368, 75)
const surge = unit('squad', 167, 337) + unit('squad', 261, 337) + unit('squad', 355, 337)
const transit = `<path d="M469 246L278 160" stroke="${paper}" stroke-width="5" stroke-dasharray="13 8"/>
  <path d="M309 156L272 157 296 186" stroke="${paper}" stroke-width="6" fill="none"/>`

export const reserveBoard = board(
  road('M96 -30Q96 75 188 75H937M-20 337H937')
  + route('M109 46Q137 75 188 75H283')
  + layer(move(gap, -113, 0), [0], [])
  + layer(gap, [1, 2], [...parked, 'moving', ...arrived])
  + layer(move(surge, -194, 0), [1], [])
  + layer(surge, [2], [...parked, 'moving', ...arrived])
  + layer(range(278, 160, 140), [], ['target', ...arrived])
  + post(178, 160, 2, false)
  + layer(shot(579, 246, 355, 337), [2], [...parked, 'moving', ...arrived])
  + post(579, 246, 1, true, 158)
  + layer(car(469, 246, 144), [0, 1, 2], parked)
  + layer(move(ring(469, 246, 65), 0, 48), [2], ['start', 'sites'])
  + layer(transit, [], ['target', 'moving'])
  + layer(ring(178, 160, 58), [], ['target'])
  + layer(car(374, 203, -156) + tag(368, 266, 112, '4 ' + de.seconds), [], ['moving'])
  + layer(shot(278, 160, 368, 75) + car(278, 160, -43), [], arrived)
  + layer(cadence(false), [], ['arrived', 'orders'])
  + layer(cadence(true) + ring(579, 246, 58), [], ['boosted']),
  { gap: pin(178, 160) },
)

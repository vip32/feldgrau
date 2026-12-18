/** @file Overhead quick-start diagrams for reading a plan, equipping a post and stopping a scout. */

import { mapLabels } from '../content/tutorialQuick'
import { board, cross, layer, move, objective, pin, post, range, ring, road, route, shot, unit } from './tutorialBoard'
import { approach } from './tutorialPlacement'

const upper = 'M-25 113H390C507 113 541 205 663 205H785'
const lower = 'M-25 307H390C507 307 541 205 663 205H785'
const attack = 'M326 113H390C507 113 541 205 663 205H745'
const breach = ['wrongMarker', 'wrongRoad', 'breach']

function plan(damaged: boolean) {
  return `<g transform="translate(540 26)" class="tm-print">
    <path d="M0 0H326V87H0Z" fill="#121e1d" stroke="#beac80" stroke-width="2"/>
    <path d="M15 15L35 8 55 15 75 8V53L55 60 35 53 15 60ZM35 8V53M55 15V60"
      stroke="#eadfbd" stroke-width="3" fill="none"/>
    <text x="92" y="27" fill="#ffd06e">${mapLabels.plan}</text>
    <text x="92" y="58" fill="#fff2ce">${mapLabels.goal}</text>
    <rect x="268" y="12" width="44" height="44" rx="4" fill="none" stroke="#ffd06e" stroke-width="3"/>
    <text class="tm-number" x="290" y="47" text-anchor="middle" fill="#ffd06e">${mapLabels.planKey}</text>
    <path d="M15 74H311" stroke="#85413a" stroke-width="9"/>
    <path d="M15 74H${damaged ? 191 : 311}" stroke="#fff2ce" stroke-width="9" stroke-dasharray="56 4"/>
  </g>`
}

const recognition = ['start', 'approaches']
export const objectiveBoard = board(
  road(lower + upper)
  + objective(785, 205)
  + layer(plan(false), [0, 1, 2], recognition)
  + layer(ring(785, 205, 72), [0], ['approaches'])
  + layer(move(unit('squad', 322, 113), -230, 0), [1], [])
  + layer(unit('squad', 322, 113) + move(route('M65 113H256'), -140, 0), [2], recognition)
  + layer('<path d="M322 150V197M785 270V306" stroke="#fff2ce" stroke-width="3"/>', [], ['start'])
  + layer(route(attack) + unit('squad', 703, 205) + cross(785, 205) + plan(true), [], breach)
  + layer(cross(245, 307), [], ['wrongRoad']),
  { objective: pin(785, 312), squad: pin(322, 208), upper: pin(179, 113), lower: pin(179, 307) },
  { objective: pin(785,205), squad: pin(322,113) },
)

const equipped = approach + route('M27 107C61 109 88 113 122 124') + range(590, 315, 245)
const crew = (angle: number) => post(590, 315, 2, true, angle)
const firstPurchase = ['start', 'select', 'role']
const secondPurchase = ['equipped', 'reopen', 'ammunition']

function cadence(double: boolean) {
  const ticks = double ? '12 10' : '12 32'
  return `<g transform="translate(46 304)" class="tm-print">
    <rect width="204" height="66" fill="#142120" stroke="#cfc8a8" stroke-width="2"/>
    <path d="M17 33H139" stroke="#ffd06e" stroke-width="28" stroke-dasharray="${ticks}"/>
    <text x="150" y="43" fill="#fff2ce">${double ? '×2' : '×1'}</text>
  </g>`
}

const magazine = `<g class="tm-print" fill="#fff2ce">
  <rect x="34" y="229" width="250" height="154" fill="#111f1c" stroke="#cfc8a8" stroke-width="2"/>
  <path d="M44 306H274" stroke="#cfc8a8" stroke-width="2"/>
  <text x="50" y="278">${mapLabels.normal}</text>
  ${unit('squad', 178, 268, 0, .66)}${unit('truck', 244, 268, 0, .66)}
  <text x="50" y="355" fill="#ffd06e">${mapLabels.ap}</text>
  ${unit('tank', 175, 344, 0, .66)}${unit('car', 247, 344, 0, .66)}
</g>`

const closeGroup = unit('truck', 540, 175) + unit('squad', 428, 175)
const armor = unit('car', 183, 142, 16, .95) + unit('tank', 304, 171, 4)
export const upgradesBoard = board(
  equipped
  + layer(move(closeGroup, -120, 0), [1], [])
  + layer(move(armor, -104, -21), [2], [])
  + layer(closeGroup, [2], [...firstPurchase, ...secondPurchase])
  + layer(armor, [], [...firstPurchase, ...secondPurchase])
  + layer(cadence(false), [0, 1, 2], firstPurchase)
  + layer(cadence(true), [], secondPurchase)
  + layer(shot(590, 315, 428, 175), [], ['equipped', 'reopen'])
  + layer(shot(590, 315, 540, 175), [], ['ammunition'])
  + layer(ring(590, 315, 56), [], ['role', 'ammunition'])
  + layer(unit('car', 390, 175) + unit('tank', 509, 175) + shot(590, 315, 509, 175) + magazine, [], ['armed'])
  + layer(crew(-139), [0, 1, 2], [...firstPurchase, 'equipped', 'reopen'])
  + layer(crew(-110), [], ['ammunition'])
  + layer(crew(-120), [], ['armed']),
  { post: pin(590, 315) },
)

const scout = unit('squad', 666, 157, -12)
  + '<path d="M702 158L729 139 695 129 707 142Z" fill="#ffd06e" stroke="#121e1d" stroke-width="3"/>'
const group = unit('squad', 428, 175)
const tail = unit('squad', 260, 165, 8)
const automatic = shot(590, 315, 428, 175)
const cooldown = `<g transform="translate(61 278)" class="tm-print" fill="#fff2ce">
  <circle cx="45" cy="45" r="44" stroke="#ffd06e" stroke-width="4" fill="#121e1d"/>
  <path d="M45 15V45L69 54" fill="none" stroke="#fff2ce" stroke-width="5"/>
  <text x="105" y="39">${mapLabels.burst}</text>
  <text x="105" y="74" fill="#ffd06e">${mapLabels.cooldown}</text>
</g>`

export const waveBoard = board(
  equipped
  + layer(move(tail + group, -122, -18), [0], [])
  + layer(tail + group, [1, 2], ['start', 'running', 'paused'])
  + layer(automatic, [1], ['running', 'paused'])
  + layer(move(scout, -120, 18), [2], [])
  + layer(scout, [], ['start', 'running', 'paused', 'aim', 'tooFar'])
  + layer(tail, [], ['aim', 'tooFar', 'held'])
  + layer(ring(666, 157, 51), [], ['paused'])
  + layer('<path d="M590 315L367 214" fill="none" stroke="#fff2ce" stroke-width="4" stroke-dasharray="9 6"/>'
    + cross(367, 214), [], ['tooFar'])
  + layer(shot(590, 315, 666, 157) + ring(785, 140, 70) + cooldown, [], ['held'])
  + layer(crew(-139), [0, 1, 2], ['start', 'running', 'paused'])
  + layer(crew(-64), [], ['aim', 'tooFar', 'held']),
  { leader: pin(666, 63), blocked: pin(260, 76) },
  { leader: pin(666,157), blocked: pin(260,165) },
)

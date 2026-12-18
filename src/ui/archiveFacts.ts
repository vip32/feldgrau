/** @file Reads representative station game values from the current attempt without issuing orders. */

import { archiveText, archiveValues as text } from '../content/archive'
import { mission } from '../content/mission'
import { formations, passengerCount } from '../content/escalation'
import { members } from '../presentation/archivePeople'
import type { Selection } from '../presentation/archiveSubject'
import { endurance } from '../simulation/combat'
import { costsFor, towerRelief } from '../simulation/rules'
import { balance, rules, type Run, type Difficulty } from '../simulation/run'
import { clock, money } from './mission'

type Sheet = { difficulty: Difficulty, site?: string, rows: { label: string, value: string | number }[] }
const seconds = (value: number) => value + ' ' + text.seconds
const points = (amount: number) => '−' + amount + ' ' + text.points

/** Describe a new crew at a named sample site, or show the selected mobile role's game values. */
export function facts(run: Run, choice: Selection): Sheet {
  const { id, upgrade, mastered } = choice
  const { station, story } = mission
  const costs = costsFor(run)
  const sheet: Sheet = { difficulty: run.difficulty, rows: [] }
  const add = (label: string, value: string | number) => sheet.rows.push({ label, value })
  switch (id) {
    case 'roof': case 'tower': case 'outpost': {
      sheet.site = id === 'roof' ? 'store' : id === 'outpost' ? 'grid4' : 'tower'
      const price = (id === 'outpost' ? costs.build : costs.occupy) + (upgrade ? costs[upgrade] : 0)
      add(text.cost, money(price + (mastered ? costs.master : 0)))
      if (upgrade === 'aa') {
        add(text.cover, mastered ? 2 : 1)
        if (id === 'tower' && run.ruleVersion >= 9) add(text.relief, seconds(towerRelief(run)))
      } else {
        add(archiveText.endurance, endurance(run, { id: sheet.site, veteran: false }))
        add(text.size, members(choice))
      }
      break
    }
    case 'reserve':
      add(text.price, money(costs.reserve))
      add(text.drive, seconds(rules.reserveSeconds))
      add(text.change, text.free)
      break
    case 'stuka':
      add(text.service, text.flying)
      add(text.pair, 2)
      add(text.radio, clock(story.radioSeconds))
      break
    case 'line': case 'runner': case 'guard':
      add(text.group, members(choice))
      add(text.health, text.varies)
      if (id === 'guard') add(text.variation, balance(run).reinforced ? text.extra : text.original)
      else if (id === 'runner') add(text.speed, text.quick)
      else add(text.breach, points(station.lossPerBreach))
      break
    case 'truck': case 'car': case 'tank': {
      const first = Object.keys(formations).find(wave => Object.values(formations[Number(wave)]).includes(id))
      add(text.first, Number(first))
      if (id === 'truck') {
        add(text.stop, passengerCount(true) + ' ' + text.passengers)
        add(text.drop, passengerCount(false) + ' ' + text.passenger)
      } else if (id === 'tank') {
        add(text.countdown, seconds(rules.captureSeconds))
        add(text.penalty, points(2*station.lossPerBreach))
      } else add(text.breach, points(station.lossPerBreach))
      break
    }
    case 'flight':
      add(text.siren, seconds(rules.airWarningSeconds))
      add(text.delay, seconds(rules.airDisableSeconds))
      add(text.blackout, seconds(rules.blackoutSeconds))
      break
  }
  return sheet
}

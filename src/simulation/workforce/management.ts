import { roles, workforce, roleUnlocked } from '../../config/employees'
import type { ItemId, Role, SaveSnapshot } from '../../models'
import { fail, ok, type Outcome } from '../economy/management'
import { post } from '../economy/ledger'
import { transfer } from '../inventory'
import { findRoute, same } from '../pathfinding'
import { obstacles } from '../core/movement'
import { recoverWorker } from './scheduler'

export type WorkforceCommand =
  | { type: 'hire'; role: Role; sequence: number }
  | { type: 'dismiss'; employeeId: string }
  | { type: 'train'; employeeId: string }
  | { type: 'assign'; employeeId: string; area: number }
  | { type: 'priority'; employeeId: string; priority: number }
  | { type: 'recoverItem'; item: ItemId }

export function manageWorkforce(state: SaveSnapshot, c: WorkforceCommand): Outcome {
  if (state.mode !== 'running') return fail('Resume the kitchen first.')
  if (state.player.restaurantId !== state.restaurant.id) return fail('Wrong restaurant.')
  if (c.type === 'hire') {
    if (c.role === 'inventory') return fail('Stock workers are no longer needed.')
    if (typeof c.role !== 'string' || !Object.hasOwn(roles, c.role) ||
      c.sequence !== state.workforce.employeeSequence) return fail('Hiring changed. Refresh the panel.')
    const def = roles[c.role]
    if (state.employees.filter((e) => e.restaurantId === state.restaurant.id).length >= workforce.limit)
      return fail('Employee limit reached.')
    if (!roleUnlocked(c.role, state.progression.fulfilledOrders,
      state.employees.some((e) => e.restaurantId === state.restaurant.id && e.role === 'chef')))
      return fail('Complete more orders or hire a chef first.')
    const preferred = c.role === 'cashier' ? 3 : 0
    const grid = { size: state.restaurant.size, revision: state.gridRevision, blocked: obstacles(state) }
    const reachable = workforce.workAreas.filter((a) => !!findRoute(grid, state.restaurant.entrance, a))
    const area = reachable.find((a) =>
      !state.employees.some((e) => same(e.workArea, a)) && same(a, workforce.workAreas[preferred]!))
      ?? reachable.find((a) => !state.employees.some((e) => same(e.workArea, a))) ?? reachable[0]
    if (!area) return fail('Work area unavailable.')
    const id = state.restaurant.id + '/employee/' + (state.workforce.employeeSequence + 1)
    if (!post(state, { type: 'expense', relatedId: id, deltaCoins: -def.cost, description: 'Hire ' + def.name }))
      return fail('Not enough coins.')
    state.workforce.employeeSequence++
    state.employees.push({
      id, restaurantId: state.restaurant.id, role: c.role, name: def.name + ' ' + state.workforce.employeeSequence,
      level: 1, experience: 0, workArea: { ...area }, tile: { ...area },
      position: { x: area.col, y: area.row }, inventory: { capacity: def.capacity, slots: [] },
      state: 'IDLE', taskId: null, route: null, nextAction: state.tick,
      nextPay: state.tick + workforce.salaryInterval, paid: true, priority: 1,
    })
    return ok(def.name + ' hired.')
  }
  if (c.type === 'recoverItem') {
    const change = transfer(state.workforce.recovery, state.player.inventory, c.item)
    if (!change) return fail('Recovery item unavailable or bag full.')
    state.workforce.recovery = change.source
    state.player.inventory = change.destination
    return ok('Item moved to your bag.')
  }
  const worker = state.employees.find((e) => e.id === c.employeeId && e.restaurantId === state.restaurant.id)
  if (!worker) return fail('Employee unavailable.')
  if (c.type === 'dismiss') {
    recoverWorker(state, worker)
    state.employees = state.employees.filter((e) => e !== worker)
    return ok(worker.name + ' dismissed. Carried items moved to recovery.')
  }
  if (c.type === 'train') {
    if (worker.level >= workforce.maxLevel) return fail('Maximum skill level reached.')
    if (worker.experience < worker.level * workforce.experiencePerLevel)
      return fail('More completed tasks required.')
    const cost = roles[worker.role].upgradeCost * worker.level
    if (!post(state, { type: 'employeeUpgrade', relatedId: worker.id, deltaCoins: -cost,
      description: worker.name + ' skill upgrade' })) return fail('Not enough coins.')
    worker.level++
    worker.inventory.capacity++
    return ok(worker.name + ' trained.')
  }
  if (c.type === 'priority') {
    if (!Number.isInteger(c.priority) || c.priority < 0 || c.priority > 2) return fail('Invalid priority.')
    worker.priority = c.priority
    return ok('Priority updated.')
  }
  if (c.type === 'assign') {
    const area = Number.isInteger(c.area) ? workforce.workAreas[c.area] : undefined
    if (!area) return fail('Invalid work area.')
    const grid = { size: state.restaurant.size, revision: state.gridRevision, blocked: obstacles(state) }
    if (!findRoute(grid, worker.tile, area)) return fail('Work area unreachable.')
    if (!same(worker.workArea, area)) worker.workArea = { ...area }
    return ok('Work area updated.')
  }
  return fail('Unknown employee command.')
}

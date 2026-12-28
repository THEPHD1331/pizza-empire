import { pizzaInfo } from '../inventory'
import { service, archetypes, type Archetype } from '../../config/customers'
import type { Customer, GameView, GridPoint, SaveSnapshot } from '../../models'
import { obstacles } from '../core/movement'
import { tickMs } from '../core/clock'
import { same, routeFor, type Grid } from '../pathfinding'
import { cancel, createOrder } from '../orders'
import { catalogue, structure, type PlaceableId } from '../../config/construction/catalogue'
import { stationFor } from '../production'
import { diningConfig } from '../../config/dining'

function random(state: SaveSnapshot) {
  state.service.seed = (Math.imul(1664525, state.service.seed) + 1013904223) >>> 0
  return state.service.seed / 4294967296
}
export function demand(view: GameView) {
  const time = service.demand[Math.floor(view.tick / service.period) % service.demand.length]!
  const appeal = view.construction.objects.reduce((n, o) => n +
    (o.definition in catalogue ? catalogue[o.definition as PlaceableId].appeal : 0), 0)
  return (
    (1 + Math.min(structure.maxAppealBonus, appeal * structure.appealPerPoint)) * time *
    (0.65 + view.service.reputation * 0.007) *
    (1 + Math.min(0.5, view.progression.fulfilledOrders * 0.025))
  )
}
function choose(state: SaveSnapshot) {
  const types = (Object.keys(archetypes) as Archetype[]).filter(
    (a) => archetypes[a].unlock <= state.progression.fulfilledOrders,
  )
  let n = random(state) * types.reduce((sum, key) => sum + archetypes[key].weight, 0)
  return types.find((key) => (n -= archetypes[key].weight) < 0) ?? 'regular'
}
function spawn(state: SaveSnapshot, slot: number) {
  const { restaurant, customers, tick } = state
  const door = restaurant.entrance
  if (
    tick < state.service.nextArrival ||
    customers.length >= service.maxCustomers ||
    slot >= service.queue.length ||
    customers.some(
      (c) => Math.hypot(c.position.x - door.col, c.position.y - door.row) < 1.1 ||
        (c.slot === null && !c.tableId),
    )
  )
    return
  const archetype = choose(state)
  const { speed, patience } = archetypes[archetype]
  customers.push({
    id: restaurant.id + '/guest/' + ++state.service.sequence,
    restaurantId: restaurant.id,
    archetype,
    speed,
    patience,
    arrived: tick,
    tile: { ...door },
    position: { x: door.col, y: door.row },
    state: 'ENTERING',
    target: { ...service.queue[slot]! },
    route: null,
    slot,
    orderId: null,
    satisfaction: null,
    retryAt: 0,
  })
  state.service.nextArrival =
    tick +
    Math.ceil((service.interval * (0.85 + random(state) * 0.3) * (1 + slot * 0.15)) / demand(state))
}

// A moving guest retains the origin cell and claims the destination for the whole edge.
function occupied(state: SaveSnapshot, c: Customer, tile: GridPoint) {
  return state.customers.some(
    (other) =>
      other !== c &&
      (same(other.tile, tile) ||
        ((other.position.x !== other.tile.col || other.position.y !== other.tile.row) &&
          other.route?.steps[0] &&
          same(other.route.steps[0], tile))),
  )
}

function walk(state: SaveSnapshot, c: Customer, grid: Grid) {
  const { position: p, tile } = c
  const centered = p.x === tile.col && p.y === tile.row
  // Finish the current edge before turning, or backtrack if its tile became impassable.
  if (centered) {
    if (same(tile, c.target)) {
      c.route = null
      return true
    }
    if (state.tick < c.retryAt) return false
    if (c.slot === null)
      grid = {
        ...grid,
        blocked: [
          ...grid.blocked.filter((t) => !same(t, tile)),
          ...service.queue.filter((t) => !same(t, tile)),
        ],
      }
    c.route = routeFor(grid, tile, c.target, c.route)
    if (!c.route) {
      if (c.slot !== null) cancel(state, c)
      else c.retryAt = state.tick + 20
      return false
    }
  }
  const step = c.route?.steps[0]
  if (!step) return false
  const next =
    c.route?.revision !== grid.revision && grid.blocked.some((t) => same(t, step)) ? tile : step
  if (occupied(state, c, next)) return false
  const dx = next.col - p.x,
    dy = next.row - p.y
  const distance = Math.hypot(dx, dy),
    stride = (c.speed * tickMs) / 1000
  if (distance <= stride) {
    p.x = next.col
    p.y = next.row
    c.tile = { ...next }
    c.route?.steps.shift()
    return same(next, c.target)
  }
  p.x += (dx * stride) / distance
  p.y += (dy * stride) / distance
  return false
}

export function advanceCustomers(state: SaveSnapshot) {
  const grid: Grid = {
    revision: state.gridRevision,
    size: state.restaurant.size,
    blocked: obstacles(state),
  }
  const counter = stationFor(state, 'counter')
  let slot = 0
  for (const c of [...state.customers]) {
    if (c.restaurantId !== state.restaurant.id) continue
    if (c.tableId && c.slot !== null) {
      const table = state.tables.find((t) => t.id === c.tableId && t.customerId === c.id)
      if (table && table.state === 'RESERVED' && state.tick >= table.until) {
        table.state = 'CLEAN'; table.customerId = null; table.until = 0
        const order = state.orders.find((o) => o.id === c.orderId)
        if (order) delete order.tableId
        delete c.tableId
      }
    }
    if (c.tableId && ['TO_TABLE', 'AT_TABLE', 'EATING', 'DINING_PAY'].includes(c.state)) {
      const table = state.tables.find((t) => t.id === c.tableId && t.customerId === c.id)
      if (!table) { delete c.tableId; c.state = 'LEAVING'; continue }
      if (c.state === 'TO_TABLE') {
        c.target = { ...table.access }
        if (walk(state, c, grid)) {
          table.state = 'OCCUPIED'
          table.until = state.tick + diningConfig.eatTicks
          c.state = 'EATING'
        } else if (state.tick > table.until) {
          table.state = 'DIRTY'; table.customerId = null
          const order = state.orders.find((o) => o.id === c.orderId)
          if (order) { order.state = 'CANCELLED'; order.allocation = [] }
          state.dining.abandoned++
          delete c.tableId; c.state = 'LEAVING'
        }
      } else if (c.state === 'EATING' && state.tick >= table.until) c.state = 'DINING_PAY'
      continue
    }
    if (
      c.slot !== null &&
      c.state !== 'PAYING' &&
      (state.tick - c.arrived >= c.patience ||
        !counter ||
        counter.disabled ||
        !counter.access.length ||
        grid.blocked.some((t) => same(c.tile, t)))
    )
      cancel(state, c)
    if (c.slot === null) {
      c.target = { ...state.restaurant.entrance }
      if (c.state === 'CANCELLED') {
        c.state = 'LEAVING'
        continue
      }
      if (walk(state, c, grid)) {
        state.customers.splice(state.customers.indexOf(c), 1)
        state.orders = state.orders.filter((o) => o.customerId !== c.id)
      }
      continue
    }
    c.slot = slot++
    c.target = { ...service.queue[c.slot]! }
    if (c.state === 'ENTERING') {
      c.state = 'FINDING_QUEUE'
      continue
    }
    if (c.state === 'FINDING_QUEUE' || c.state === 'WAITING_IN_QUEUE') {
      if (!walk(state, c, grid)) continue
      c.state = c.slot === 0 ? 'PLACING_ORDER' : 'WAITING_IN_QUEUE'
      if (!c.orderId) {
        const options = state.progression.unlockedRecipes
        // Keep a way to serve with empty pockets or a shelf full of surplus.
        const spare = counter.inventory.slots[0]
        const stocked = spare && pizzaInfo(spare.itemId)?.recipe.id
        const id =
          stocked && options.includes(stocked)
            ? stocked
            : state.restaurant.coins < service.lowBalance
              ? 'margherita'
              : options[Math.floor(random(state) * options.length)]!
        createOrder(state, c, id, c.archetype === 'family' ? 2 : 1)
      }
    }
  }
  if (counter && !counter.disabled) spawn(state, slot)
}

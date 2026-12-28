import { editLayout, type EditorCommand } from './editor'
import { constructionConfig as config } from '../../config/construction'
import type { GridPoint, SaveSnapshot } from '../../models'
import { service } from '../../config/customers'
import { obstacles, walkable } from '../core/movement'
import { findRoute, same } from '../pathfinding'
import { post } from '../economy/ledger'
import { fail, ok } from '../economy/management'

export type BuildCommand = EditorCommand
  | { type: 'expand'; revision: number }
  | { type: 'automate'; revision: number }
  | { type: 'placeTable'; tile: GridPoint; revision: number }
  | { type: 'moveTable'; id: string; tile: GridPoint; revision: number }
  | { type: 'sellTable'; id: string; revision: number }

function accessFor(tile: GridPoint): GridPoint { return { col: tile.col - 1, row: tile.row } }

function validate(state: SaveSnapshot, tile: GridPoint, omit?: string) {
  if (!Number.isInteger(tile.col) || !Number.isInteger(tile.row)) return false
  const size = state.restaurant.size
  const blocked = obstacles(state).filter((t) => !omit || !same(t, state.tables.find((x) => x.id === omit)!.tile))
  if (tile.col < 0 || tile.row < 0 || tile.col >= size || tile.row >= size ||
    blocked.some((t) => same(t, tile))) return false
  const protectedTiles = [state.restaurant.entrance, ...service.queue,
    ...state.stations.flatMap((s) => s.access),
    ...state.tables.filter((t) => t.id !== omit).map((t) => t.access), accessFor(tile)]
  const next = [...blocked, tile]
  if (protectedTiles.some((t) => !walkable({ x: t.col, y: t.row }, size, next))) return false
  if (!walkable(state.player.position, size, next) ||
    state.employees.some((e) => !walkable(e.position, size, next)) ||
    state.customers.some((c) => !walkable(c.position, size, next))) return false
  const grid = { size, revision: state.gridRevision + 1, blocked: next }
  return protectedTiles.every((t) => !!findRoute(grid, state.restaurant.entrance, t))
}

export function construct(state: SaveSnapshot, c: BuildCommand) {
  if (c.type === 'placeObject' || c.type === 'editObject' || c.type === 'removeObject' || c.type === 'expandZone' || c.type === 'paintFloor' || c.type === 'customize')
    return editLayout(state, c)
  if (state.mode !== 'running' || c.revision !== state.gridRevision) return fail('Layout changed. Try again.')
  if (c.type === 'automate') {
    const cost = config.automationCosts[state.construction.automationLevel]
    if (cost === undefined) return fail('Automation is fully upgraded.')
    if (!post(state, { type: 'equipmentUpgrade', relatedId: state.restaurant.id,
      deltaCoins: -cost, description: 'Automation upgrade' })) return fail('Not enough coins.')
    state.construction.automationLevel++
    state.gridRevision++
    return ok('Automation speed upgraded.')
  }
  if (c.type === 'expand') {
    if (state.construction.expanded || state.progression.fulfilledOrders < config.expansionOrders)
      return fail('Complete three orders to unlock expansion.')
    if (!post(state, { type: 'expense', relatedId: state.restaurant.id, deltaCoins: -config.expansionCost,
      description: 'Restaurant expansion' })) return fail('Not enough coins.')
    state.restaurant.size = config.expandedSize
    state.construction.expanded = true
    state.construction.zone = 1
    state.gridRevision++
    return ok('Restaurant expanded to 10 × 10.')
  }
  if (!state.construction.expanded) return fail('Expand the restaurant first.')
  if (c.type === 'placeTable') {
    if (state.tables.length >= config.maxTables || !c.tile || !validate(state, c.tile))
      return fail('That tile is occupied or blocks access.')
    const id = state.restaurant.id + '/built-table/' + (state.construction.sequence + 1)
    if (!post(state, { type: 'expense', relatedId: id, deltaCoins: -config.tableCost,
      description: 'New dining table' })) return fail('Not enough coins.')
    state.construction.sequence++
    state.tables.push({ id, restaurantId: state.restaurant.id, tile: { ...c.tile }, access: accessFor(c.tile),
      seats: 4, state: 'CLEAN', customerId: null, until: 0 })
    state.construction.purchasedTables.push(id)
  } else {
    const table = state.tables.find((t) => t.id === c.id && t.restaurantId === state.restaurant.id)
    if (!table || !state.construction.purchasedTables.includes(table.id) || table.state !== 'CLEAN')
      return fail('Only your empty, clean purchased tables can be changed.')
    if (c.type === 'moveTable') {
      if (!c.tile || !validate(state, c.tile, table.id)) return fail('That tile is occupied or blocks access.')
      table.tile = { ...c.tile }; table.access = accessFor(c.tile)
      const record = state.construction.objects.find((o) => o.id === table.id)
      if (record) { record.tile = { ...c.tile }; record.rotation = 0 }
    } else {
      if (!post(state, { type: 'sale', relatedId: table.id, deltaCoins: config.tableResale,
        description: 'Table resale' })) return fail('Resale failed.')
      state.tables = state.tables.filter((t) => t !== table)
      state.construction.objects = state.construction.objects.filter((o) => o.id !== table.id)
      state.construction.purchasedTables = state.construction.purchasedTables.filter((id) => id !== table.id)
    }
  }
  state.gridRevision++
  return ok('Layout updated.')
}



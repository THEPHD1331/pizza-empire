import { describe, expect, it } from 'vitest'
import { catalogue, geometry, type PlaceableId, type Rotation } from '../../src/config/construction/catalogue'
import { initialState } from '../../src/simulation/core/initial'
import { construct, type BuildCommand } from '../../src/simulation/construction'
import { obstacles } from '../../src/simulation/core/movement'
import { advanceCustomers } from '../../src/simulation/customers'
import { advanceProduction } from '../../src/simulation/production'
import { advanceWorkforce } from '../../src/simulation/workforce/scheduler'
import { manageWorkforce } from '../../src/simulation/workforce/management'
import { allocate } from '../../src/simulation/orders'
import { createSimulation } from '../../src/simulation/core/simulation'
import type { SaveSnapshot } from '../../src/models'

function building() {
  const s = initialState()
  s.mode = 'building'; s.restaurant.coins = 5000; s.progression.fulfilledOrders = 15
  expect(construct(s, { type: 'expandZone', revision: s.gridRevision }).success).toBe(true)
  expect(construct(s, { type: 'expandZone', revision: s.gridRevision }).success).toBe(true)
  return s
}
function place(s: SaveSnapshot, definition: PlaceableId, rotation: Rotation = 0) {
  for (let row = 0; row < s.restaurant.size; row++) for (let col = 0; col < s.restaurant.size; col++) {
    const command: BuildCommand = { type: 'placeObject', definition, tile: { col, row }, rotation, revision: s.gridRevision }
    if (construct(structuredClone(s), command).success) {
      expect(construct(s, command).success).toBe(true)
      return s.construction.objects.at(-1)!.id
    }
  }
  throw new Error('No valid placement for ' + definition)
}
describe('construction editor', () => {
  it('rotates footprints and interaction tiles around the anchor', () => {
    expect(geometry('oven', { col: 4, row: 4 }, 1).footprint).toEqual([{ col: 4, row: 4 }, { col: 4, row: 5 }])
    expect(geometry('oven', { col: 4, row: 4 }, 2).footprint).toEqual([{ col: 4, row: 4 }, { col: 3, row: 4 }])
    expect(geometry('oven', { col: 4, row: 4 }, 1).access).not.toContainEqual({ col: 4, row: 5 })
  })
  it('rejects invalid and stale edits without spending or changing layout', () => {
    const s = building(), before = structuredClone(s)
    for (const tile of [s.restaurant.entrance, { col: -1, row: 0 }, s.stations[0]!.tile]) {
      expect(construct(s, { type: 'placeObject', definition: 'oven', tile, rotation: 0, revision: s.gridRevision }).success).toBe(false)
      expect(s).toEqual(before)
    }
    expect(construct(s, { type: 'placeObject', definition: 'plant', tile: { col: 10, row: 10 }, rotation: 0, revision: 0 }).success).toBe(false)
    expect(s).toEqual(before)
  })
  it('moves, rotates and sells stations without losing identity or charging twice', () => {
    const s = building(), id = place(s, 'oven')
    const station = s.stations.find((v) => v.id === id)!
    station.level = 1
    const original = { ...station.tile }
    let moved = false
    for (let row = 0; row < 12 && !moved; row++) for (let col = 0; col < 12 && !moved; col++) {
      const command = { type: 'editObject', id, tile: { col, row }, rotation: 1, revision: s.gridRevision } as const
      if (construct(structuredClone(s), command).success) { expect(construct(s, command).success).toBe(true); moved = true }
    }
    expect(moved).toBe(true)
    expect(station.level).toBe(1)
    expect(obstacles(s)).not.toEqual(expect.arrayContaining([original, { col: original.col + 1, row: original.row }]))
    station.jobs.push({ recipe: 'margherita', serial: 99, started: 0, due: 10 })
    expect(construct(s, { type: 'removeObject', id, revision: s.gridRevision }).success).toBe(false)
    station.jobs = []
    const coins = s.restaurant.coins
    expect(construct(s, { type: 'removeObject', id, revision: s.gridRevision }).success).toBe(true)
    expect(s.restaurant.coins).toBe(coins + catalogue.oven.resale)
    expect(construct(s, { type: 'removeObject', id, revision: s.gridRevision }).success).toBe(false)
  })
  it('supports floor, wall, seating and design changes', () => {
    const s = building()
    const wall = place(s, 'wall', 1), chair = place(s, 'chair')
    expect(obstacles(s)).toContainEqual(s.construction.objects.find((o) => o.id === wall)!.tile)
    expect(s.tables.find((t) => t.id === chair)?.seats).toBe(2)
    s.tables.find((t) => t.id === chair)!.state = 'RESERVED'
    expect(construct(s, { type: 'removeObject', id: chair, revision: s.gridRevision }).success).toBe(false)
    expect(construct(s, { type: 'customize', name: 'Olive Garden', palette: 1, revision: s.gridRevision }).success).toBe(true)
    expect(construct(s, { type: 'paintFloor', tile: { col: 11, row: 11 }, palette: 2, revision: s.gridRevision }).success).toBe(true)
    expect(s.construction.floorTiles).toEqual([{ tile: { col: 11, row: 11 }, palette: 2 }])
    expect(construct(s, { type: 'customize', name: '', palette: 99, revision: s.gridRevision }).success).toBe(false)
  })
  it('rejects a decoration that seals the only route to a dining table', () => {
    const s = building()
    s.restaurant.plants.push(...Array.from({ length: 11 }, (_, row) => ({ col: 8, row })))
    s.tables.push({ id: 'test-table', restaurantId: s.restaurant.id, tile: { col: 11, row: 10 },
      access: { col: 10, row: 10 }, seats: 2, state: 'CLEAN', customerId: null, until: 0 })
    const before = structuredClone(s)
    const result = construct(s, { type: 'placeObject', definition: 'plant', tile: { col: 8, row: 11 },
      rotation: 0, revision: s.gridRevision })
    expect(result.success).toBe(false)
    expect(result.message).toContain('route')
    expect(s).toEqual(before)
  })
  it('uses newly placed production stations for autonomous service', () => {
    const s = building()
    const prep = place(s, 'prep'), oven = place(s, 'oven')
    s.stations.filter((v) => (v.kind === 'prep' && v.id !== prep) || (v.kind === 'oven' && v.id !== oven)).forEach((v) => { v.disabled = true })
    s.mode = 'running'
    for (const role of ['chef', 'cashier'] as const)
      expect(manageWorkforce(s, { type: 'hire', role, sequence: s.workforce.employeeSequence }).success).toBe(true)
    for (let i = 0; i < 3000 && !s.workforce.tasks.some((t) => t.type === 'produce' && t.state === 'COMPLETED'); i++) {
      s.tick++; advanceCustomers(s); advanceProduction(s, () => allocate(s)); advanceWorkforce(s)
    }
    const task = s.workforce.tasks.find((t) => t.type === 'produce' && t.state === 'COMPLETED')
    expect(task?.prepId).toBe(prep); expect(task?.ovenId).toBe(oven)
  })
  it('keeps customer service working after moving the original counter', () => {
    const s = building(), counter = s.stations.find((v) => v.kind === 'counter')!
    let moved = false
    for (let row = 0; row < 12 && !moved; row++) for (let col = 0; col < 12 && !moved; col++) {
      const command = { type: 'editObject', id: counter.id, tile: { col, row }, rotation: 1, revision: s.gridRevision } as const
      if (construct(structuredClone(s), command).success) moved = construct(s, command).success
    }
    expect(moved).toBe(true)
    s.mode = 'running'
    for (const role of ['chef', 'cashier'] as const)
      expect(manageWorkforce(s, { type: 'hire', role, sequence: s.workforce.employeeSequence }).success).toBe(true)
    for (let i = 0; i < 3000 && s.progression.fulfilledOrders === 15; i++) {
      s.tick++; advanceCustomers(s); advanceProduction(s, () => allocate(s)); advanceWorkforce(s)
    }
    expect(s.progression.fulfilledOrders).toBeGreaterThan(15)
  })
  it('freezes ticks in the editor and previews without committing', () => {
    const sim = createSimulation()
    sim.dispatch({ type: 'start' }); sim.dispatch({ type: 'enterBuild' })
    const before = sim.snapshot()
    sim.frame(250)
    const command = { type: 'placeObject', definition: 'plant', tile: { col: 4, row: 2 }, rotation: 0, revision: 0 } as const
    sim.previewBuild(command)
    expect(sim.snapshot()).toEqual(before)
    expect(sim.dispatch({ type: 'exitBuild' })).toBe(true)
    sim.frame(250)
    expect(sim.snapshot().tick).toBeGreaterThan(before.tick)
  })
})

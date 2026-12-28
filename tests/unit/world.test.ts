import { it, expect, describe } from 'vitest'
import { project, unproject, screenTile, framing, inFront } from '../../src/game/camera/projection'
import { obstacles, walkable } from '../../src/simulation/core/movement'
import { createSimulation } from '../../src/simulation/core/simulation'
import { initialState } from '../../src/simulation/core/initial'
import { target } from '../../src/simulation/core/interactions'
import { add, count, remove, transfer, valid } from '../../src/simulation/inventory'
import type { Inventory } from '../../src/models'

describe('world geometry', () => {
  it('round trips points and selects tiles after camera changes', () => {
    for (const zoom of [0.85, 1, 1.75])
      for (const point of [
        { x: 0, y: 0 },
        { x: 2.25, y: 4.67 },
        { x: 7, y: 7 },
      ]) {
        const camera = framing(888, 512, { x: 3, y: 5 }, zoom)
        const screen = project(point, camera)
        const original = unproject(screen, camera)
        expect(original.x).toBeCloseTo(point.x)
        expect(original.y).toBeCloseTo(point.y)
        expect(screenTile(screen, camera)).toEqual({
          col: Math.round(point.x),
          row: Math.round(point.y),
        })
      }
  })
  it('allows access, blocks furniture and sorts against both ends of a long counter', () => {
    const view = createSimulation().snapshot(),
      blocked = obstacles(view)
    for (const { col, row } of blocked) expect(walkable({ x: col, y: row }, 8, blocked)).toBe(false)
    for (const s of view.stations)
      for (const { col, row } of s.access) expect(walkable({ x: col, y: row }, 8, blocked)).toBe(true)
    const footprint = view.stations.find((s) => s.kind === 'counter')!.footprint
    expect(inFront({ x: 5, y: 4 }, footprint)).toBe(false)
    expect(inFront({ x: 7, y: 2 }, footprint)).toBe(true)
    for (const x of [-0.4, 7.4, NaN]) expect(walkable({ x, y: 2 }, 8, blocked)).toBe(false)
  })
  it('normalizes speed and brakes while preserving fixed-step movement', () => {
    for (const y of [0, 1]) {
      const sim = createSimulation()
      sim.dispatch({ type: 'start' })
      sim.dispatch({ type: 'move', x: -1, y: -y })
      sim.frame(200)
      const { velocity: v } = sim.snapshot().player
      expect(Math.hypot(v.x, v.y)).toBeCloseTo(3.6)
      sim.frame(25)
      expect(sim.interpolated().x).toBeGreaterThan(sim.snapshot().player.position.x)
      sim.dispatch({ type: 'move', x: 0, y: 0 })
      sim.frame(200)
      expect(sim.snapshot().player.velocity).toEqual({ x: 0, y: 0 })
    }
  })
  it('cannot cross walls or corner cells during sustained input', () => {
    const sim = createSimulation()
    const blocked = obstacles(sim.snapshot())
    sim.dispatch({ type: 'start' })
    for (const [x, y] of [
      [-1, -1],
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
      [-1, 0],
      [0, -1],
      [-1, 1],
    ] as const) {
      sim.dispatch({ type: 'move', x, y })
      for (let i = 0; i < 65; i++) {
        sim.frame(50)
        expect(walkable(sim.snapshot().player.position, 8, blocked)).toBe(true)
      }
    }
  })
})

describe('stock', () => {
  const empty: Inventory = { capacity: 3, slots: [] }
  it('validates IDs, quantities and total units instead of stack count', () => {
    const bag = add(empty, 'dough', 2)!
    expect(count(add(bag, 'cheese')!)).toBe(3)
    expect(add(bag, 'dough', 2)).toBeNull()
    expect(remove(bag, 'dough', 3)).toBeNull()
    expect(remove(bag, 'dough', 2)).toEqual(empty)
    for (const n of [0, -1, 1.5, Infinity, NaN]) expect(add(bag, 'sauce', n)).toBeNull()
    expect(add(bag, 'fake' as never)).toBeNull()
    expect(valid({ ...bag, slots: [...bag.slots, ...bag.slots] })).toBe(false)
  })
  it('preserves both inputs and rejects overflows and self-transfer', () => {
    const bag = add(empty, 'dough', 3)!
    expect(transfer(bag, bag, 'dough')).toBeNull()
    expect(transfer(bag, add(empty, 'cheese', 3)!, 'dough')).toBeNull()
    const result = transfer(bag, empty, 'dough', 2)!
    expect(count(result.source) + count(result.destination)).toBe(3)
    expect(count(bag)).toBe(3)
    expect(count(empty)).toBe(0)
  })
  it('prepares pizza only at the station and freezes while paused', () => {
    const sim = createSimulation(() => {
      const state = initialState()
      state.player.position = { x: 3, y: 5 }
      return state
    })
    sim.dispatch({ type: 'start' })
    const prepare = { type: 'interact', stationId: 'little-olive/prep', action: 'prepare' } as const
    expect(sim.select(target)?.kind).toBe('prep')
    expect(sim.dispatch(prepare)).toBe(true)
    expect(sim.dispatch(prepare)).toBe(false)
    sim.dispatch({ type: 'pause' })
    const before = sim.snapshot()
    sim.frame(250)
    expect(sim.snapshot()).toEqual(before)
  })
})

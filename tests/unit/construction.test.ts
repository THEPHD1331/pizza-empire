import { describe, expect, it } from 'vitest'
import { initialState } from '../../src/simulation/core/initial'
import { construct } from '../../src/simulation/construction'
import { obstacles } from '../../src/simulation/core/movement'

describe('restaurant growth', () => {
  it('unlocks expansion, places, moves and resells a functional table', () => {
    const s = initialState()
    s.mode = 'running'
    s.restaurant.coins = 500
    expect(construct(s, { type: 'expand', revision: 0 }).success).toBe(false)
    s.progression.fulfilledOrders = 3
    expect(construct(s, { type: 'expand', revision: 0 }).success).toBe(true)
    expect(s.restaurant.size).toBe(10)
    expect(s.restaurant.coins).toBe(320)
    expect(construct(s, { type: 'placeTable', tile: { col: 8, row: 8 }, revision: 0 }).success).toBe(false)
    expect(construct(s, { type: 'placeTable', tile: { col: 8, row: 8 }, revision: 1 }).success).toBe(true)
    const id = s.construction.purchasedTables[0]!
    expect(obstacles(s)).toContainEqual({ col: 8, row: 8 })
    expect(construct(s, { type: 'moveTable', id, tile: { col: 9, row: 8 }, revision: 2 }).success).toBe(true)
    s.tables.find((t) => t.id === id)!.state = 'OCCUPIED'
    expect(construct(s, { type: 'sellTable', id, revision: 3 }).success).toBe(false)
    s.tables.find((t) => t.id === id)!.state = 'CLEAN'
    expect(construct(s, { type: 'sellTable', id, revision: 3 }).success).toBe(true)
    expect(s.restaurant.coins).toBe(297)
  })
  it('rejects collisions without spending and applies automation upgrades', () => {
    const s = initialState()
    s.mode = 'running'
    s.progression.fulfilledOrders = 3
    s.restaurant.coins = 500
    construct(s, { type: 'expand', revision: 0 })
    const balance = s.restaurant.coins
    expect(construct(s, { type: 'placeTable', tile: s.restaurant.entrance, revision: 1 }).success).toBe(false)
    expect(s.restaurant.coins).toBe(balance)
    expect(construct(s, { type: 'automate', revision: 1 }).success).toBe(true)
    expect(s.construction.automationLevel).toBe(1)
    expect(construct(s, { type: 'automate', revision: 1 }).success).toBe(false)
  })
})

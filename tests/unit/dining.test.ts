import { describe, expect, it } from 'vitest'
import { initialState } from '../../src/simulation/core/initial'
import { advanceCustomers } from '../../src/simulation/customers'
import { advanceProduction } from '../../src/simulation/production'
import { advanceWorkforce } from '../../src/simulation/workforce/scheduler'
import { manageWorkforce } from '../../src/simulation/workforce/management'
import { allocate } from '../../src/simulation/orders'
import { tableAction } from '../../src/simulation/dining'
import { roles } from '../../src/config/employees'

describe('dine-in and support', () => {
  it('cleans only dirty tables within reach', () => {
    const s = initialState()
    s.mode = 'running'
    const table = s.tables[0]!
    table.state = 'DIRTY'
    expect(tableAction(s, table.id, 'clean').success).toBe(false)
    s.player.position = { x: table.access.col, y: table.access.row }
    expect(tableAction(s, table.id, 'clean').success).toBe(true)
    expect(table.state).toBe('CLEAN')
    expect(tableAction(s, table.id, 'clean').success).toBe(false)
  })

  it('runs mixed service, cleans tables and purchases stock with a stationary owner', () => {
    const s = initialState()
    s.mode = 'running'
    s.progression.fulfilledOrders = 12
    s.restaurant.coins = 1000
    for (const role of (Object.keys(roles) as (keyof typeof roles)[]).filter((r) => r !== 'inventory'))
      expect(manageWorkforce(s, { type: 'hire', role, sequence: s.workforce.employeeSequence }).success).toBe(true)
    for (let i = 0; i < 16000; i++) {
      s.tick++
      advanceCustomers(s)
      advanceProduction(s, () => allocate(s))
      advanceWorkforce(s)
      expect(s.restaurant.coins).toBeGreaterThanOrEqual(0)
    }
    expect(s.dining.completed).toBeGreaterThan(0)
    expect(s.workforce.tasks.some((t) => t.type === 'clean' && t.state === 'COMPLETED') ||
      s.employees.some((e) => e.role === 'cleaner' && e.experience > 0)).toBe(true)
    expect(s.employees.find((e) => e.role === 'waiter')!.experience).toBeGreaterThan(0)
    expect(s.ledger.earned).toBeGreaterThan(0)
    expect(Object.keys(s.ledger.paid).length).toBeGreaterThan(0)
    expect(s.player.position).toEqual({ x: 4, y: 4 })
  })
})

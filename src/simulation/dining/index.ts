import { diningConfig } from '../../config/dining'
import { recipes } from '../../config/recipes'
import type { SaveSnapshot } from '../../models'
import { fail, ok } from '../economy/management'
import { post } from '../economy/ledger'
import { payable } from '../orders'
import { movement } from '../../config/player'
import { claimed } from '../workforce/claims'

export function tableAction(state: SaveSnapshot, tableId: string, action: 'clean' | 'pay', workerTask?: string) {
  if (action !== 'clean' && action !== 'pay') return fail('Unknown table action.')
  const table = state.tables.find((t) => t.id === tableId && t.restaurantId === state.restaurant.id)
  if (state.mode !== 'running' || !table || claimed(state, tableId, workerTask)) return fail('Table unavailable.')
  if (!workerTask && Math.hypot(state.player.position.x - table.access.col,
    state.player.position.y - table.access.row) > movement.reach) return fail('Move beside the table.')
  if (action === 'clean') {
    if (table.state !== 'DIRTY') return fail('Table does not need cleaning.')
    table.state = 'CLEAN'; table.customerId = null; table.until = 0
    return ok('Table cleaned.')
  }
  const guest = state.customers.find((c) => c.id === table.customerId && c.tableId === table.id)
  const order = state.orders.find((o) => o.id === guest?.orderId)
  if (!guest || guest.state !== 'DINING_PAY' || !order || order.state !== 'SERVED') return fail('Payment not ready.')
  const amount = payable(state, order)
  const tx = post(state, { type: 'sale', relatedId: order.id, deltaCoins: amount,
    description: recipes[order.recipeId].name + ' dine-in' })
  if (!tx) return fail('Payment rejected.')
  order.state = 'COMPLETED'
  guest.state = 'LEAVING'; delete guest.tableId
  guest.target = { ...state.restaurant.entrance }
  table.state = 'DIRTY'; table.customerId = null; table.until = 0
  state.dining.completed++
  state.progression.fulfilledOrders++
  state.service.reputation = Math.max(0, Math.min(100, state.service.reputation + ((guest.satisfaction ?? 0) >= 60 ? 2 : -1)))
  for (const r of Object.values(recipes))
    if (r.unlockSales <= state.progression.fulfilledOrders && !state.progression.unlockedRecipes.includes(r.id))
      state.progression.unlockedRecipes.push(r.id)
  return ok('Dine-in payment +' + amount, { type: 'sale', pizza: order.delivered[0]!, transaction: tx })
}

export function diningMetrics(state: import('../../models').GameView) {
  const has = (role: import('../../models').Role) => state.employees.some((e) => e.role === role)
  return { completed: state.progression.fulfilledOrders, abandoned: state.dining.abandoned,
    revenue: state.ledger.earned, costs: state.ledger.spent, profit: state.ledger.earned - state.ledger.spent,
    seats: state.tables.reduce((n, t) => n + t.seats, 0), reputation: state.service.reputation,
    unlocked: state.progression.fulfilledOrders >= diningConfig.unlockOrders,
    milestones: [
      { name: 'First sale', done: state.progression.fulfilledOrders >= 1 },
      { name: 'First chef', done: has('chef') },
      { name: 'Automated takeaway', done: has('chef') && has('cashier') },
      { name: 'Dine-in', done: state.dining.completed > 0 },
      { name: 'Full human automation', done: has('chef') && has('cashier') && has('waiter') && has('cleaner') },
    ],
    bottleneck: state.employees.some((e) => !e.paid) ? 'Staff waiting for salary funds'
      : state.tables.some((t) => t.state === 'DIRTY') ? 'Tables need cleaning'
        : state.workforce.tasks.some((t) => t.type === 'restock' && t.state === 'PENDING') ? 'Stock needs replenishment'
          : '',
  }
}

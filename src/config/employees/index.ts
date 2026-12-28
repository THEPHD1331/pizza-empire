import type { Role, GridPoint } from '../../models'

export const workforce = {
  limit: 8,
  salaryInterval: 20 * 60,
  salaryRetry: 20,
  decisionInterval: 5,
  maxLevel: 3,
  experiencePerLevel: 5,
  workArea: { col: 4, row: 3 } satisfies GridPoint,
  workAreas: [
    { col: 4, row: 3 }, { col: 3, row: 4 }, { col: 4, row: 5 }, { col: 5, row: 5 },
    { col: 1, row: 2 }, { col: 5, row: 1 }, { col: 3, row: 6 }, { col: 5, row: 6 },
  ] satisfies GridPoint[],
} as const

export const roles = {
  chef: {
    name: 'Chef', unlockAfterOrders: 6, cost: 65, salary: 5,
    speed: 2.7, actionTicks: 6, capacity: 3, upgradeCost: 30,
  },
  cashier: {
    name: 'Cashier', unlockAfterOrders: 6, cost: 45, salary: 3,
    speed: 2.9, actionTicks: 5, capacity: 1, upgradeCost: 25,
  },
  inventory: { name: 'Inventory worker', unlockAfterOrders: 8, cost: 35, salary: 3, speed: 2.7, actionTicks: 6, capacity: 3, upgradeCost: 25 },
  waiter: { name: 'Waiter', unlockAfterOrders: 8, cost: 40, salary: 3, speed: 3, actionTicks: 5, capacity: 3, upgradeCost: 25 },
  cleaner: { name: 'Cleaner', unlockAfterOrders: 8, cost: 30, salary: 2, speed: 2.8, actionTicks: 12, capacity: 1, upgradeCost: 20 },
  general: { name: 'General worker', unlockAfterOrders: 12, cost: 50, salary: 4, speed: 2.5, actionTicks: 10, capacity: 3, upgradeCost: 30 },
} as const satisfies Record<Role, {
  name: string; unlockAfterOrders: number; cost: number; salary: number
  speed: number; actionTicks: number; capacity: number; upgradeCost: number
}>

export function roleUnlocked(role: Role, orders: number, hasChef: boolean) {
  return orders >= roles[role].unlockAfterOrders && (role === 'chef' || hasChef)
}

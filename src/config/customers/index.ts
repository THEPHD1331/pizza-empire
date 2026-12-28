import type { GridPoint } from '../../models'

export const archetypes = {
  regular: {
    name: 'Regular',
    speed: 2.15,
    patience: 2400,
    unlock: 0,
    weight: 65,
    color: '#249f89',
    tip: 0,
  },
  office: {
    name: 'Office worker',
    speed: 2.6,
    patience: 1500,
    unlock: 3,
    weight: 24,
    color: '#4475bb',
    tip: 2,
  },
  family: {
    name: 'Family',
    speed: 1.85,
    patience: 2600,
    unlock: 6,
    weight: 20,
    color: '#ed8346',
    tip: 2,
  },
  premium: {
    name: 'Premium',
    speed: 2.2,
    patience: 1900,
    unlock: 10,
    weight: 10,
    color: '#9d60ab',
    tip: 4,
  },
  critic: {
    name: 'Food critic',
    speed: 2,
    patience: 1600,
    unlock: 15,
    weight: 2,
    color: '#c8464a',
    tip: 5,
  },
} as const
export type Archetype = keyof typeof archetypes
export const service = {
  seed: 1712,
  lowBalance: 14,
  firstArrival: 22,
  interval: 320,
  maxCustomers: 4,
  demand: [1, 1.3, 0.8, 1.5],
  period: 1200,
  tipScore: 85,
  queue: [
    { col: 6, row: 5 },
    { col: 6, row: 6 },
    { col: 6, row: 7 },
  ] satisfies GridPoint[],
  shelfSize: 8,
}

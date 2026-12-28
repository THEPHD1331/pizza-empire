import type { GridPoint, StationKind } from '../../models'

function tiles(...pairs: [number, number][]): GridPoint[] {
  return pairs.map(([col, row]) => ({ col, row }))
}

export const layout = {
  store: {
    name: 'Ingredient store',
    tile: { col: 0, row: 2 },
    footprint: tiles([0, 1], [0, 2], [0, 3]),
    access: tiles([1, 1], [1, 2], [1, 3]),
  },
  prep: {
    name: 'Prep table',
    tile: { col: 1, row: 5 },
    footprint: tiles([0, 5], [1, 5], [2, 5]),
    access: tiles([0, 4], [1, 4], [2, 4], [3, 5], [0, 6], [1, 6], [2, 6]),
  },
  oven: {
    name: 'Brick oven',
    tile: { col: 2, row: 0 },
    footprint: tiles([1, 0], [2, 0], [3, 0]),
    access: tiles([2, 1], [3, 1], [4, 0]),
  },
  counter: {
    name: 'Serving counter',
    tile: { col: 6, row: 3 },
    footprint: tiles([6, 2], [6, 3], [6, 4]),
    access: tiles([5, 2], [5, 3], [5, 4], [6, 1], [6, 5], [7, 3], [7, 4]),
  },
} satisfies Record<
  StationKind,
  { name: string; tile: GridPoint; footprint: GridPoint[]; access: GridPoint[] }
>
export const planters = tiles([0, 7], [7, 0], [5, 7], [7, 1])
export const entrance = { col: 7, row: 7 }

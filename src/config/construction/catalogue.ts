import { layout } from '../equipment'
import type { GridPoint, StationKind } from '../../models'

export type Category = 'Production' | 'Service' | 'Dining' | 'Decorations' | 'Structural'
export type PlaceableId = 'prep' | 'oven' | 'storage' | 'packaging' | 'counter' | 'pickup' | 'table' | 'chair' | 'plant' | 'light' | 'sign' | 'wall'
export type Rotation = 0 | 1 | 2 | 3
export type DefinitionId = PlaceableId | 'originalStore' | 'originalPrep' | 'originalOven' | 'originalCounter'
export const originalKinds = { originalStore: 'store', originalPrep: 'prep', originalOven: 'oven', originalCounter: 'counter' } as const
export interface Placeable {
  name: string
  category: Category
  cost: number
  resale: number
  width: number
  height: number
  factory: StationKind | 'table' | 'decor'
  seats?: number
  unlock: number
  asset: string
  appeal: number
}
export const catalogue: Record<PlaceableId, Placeable> = {
  prep: { name: 'Prep table', category: 'Production', cost: 65, resale: 32, width: 2, height: 1, factory: 'prep', unlock: 0, asset: 'prep', appeal: 0 },
  oven: { name: 'Pizza oven', category: 'Production', cost: 100, resale: 50, width: 2, height: 1, factory: 'oven', unlock: 3, asset: 'oven', appeal: 0 },
  storage: { name: 'Pizza storage shelf', category: 'Production', cost: 35, resale: 17, width: 1, height: 1, factory: 'counter', unlock: 0, asset: 'storage', appeal: 0 },
  packaging: { name: 'Packaging counter', category: 'Production', cost: 55, resale: 27, width: 2, height: 1, factory: 'counter', unlock: 3, asset: 'packaging', appeal: 0 },
  counter: { name: 'Serving counter', category: 'Service', cost: 55, resale: 27, width: 2, height: 1, factory: 'counter', unlock: 0, asset: 'counter', appeal: 0 },
  pickup: { name: 'Pickup counter', category: 'Service', cost: 45, resale: 22, width: 1, height: 1, factory: 'counter', unlock: 3, asset: 'pickup', appeal: 0 },
  table: { name: 'Dining table', category: 'Dining', cost: 45, resale: 22, width: 1, height: 1, factory: 'table', seats: 4, unlock: 0, asset: 'table', appeal: 0 },
  chair: { name: 'Two-seat bench', category: 'Dining', cost: 20, resale: 10, width: 1, height: 1, factory: 'table', seats: 2, unlock: 0, asset: 'chair', appeal: 0 },
  plant: { name: 'Potted plant', category: 'Decorations', cost: 15, resale: 7, width: 1, height: 1, factory: 'decor', unlock: 0, asset: 'plant', appeal: 1 },
  light: { name: 'Floor lamp', category: 'Decorations', cost: 20, resale: 10, width: 1, height: 1, factory: 'decor', unlock: 0, asset: 'light', appeal: 1 },
  wall: { name: 'Partition wall', category: 'Structural', cost: 30, resale: 15, width: 2, height: 1, factory: 'decor', unlock: 0, asset: 'wall', appeal: 0 },
  sign: { name: 'Pizza sign', category: 'Decorations', cost: 25, resale: 12, width: 1, height: 1, factory: 'decor', unlock: 0, asset: 'sign', appeal: 1 },
}
export const categories: Category[] = ['Production', 'Service', 'Dining', 'Decorations', 'Structural']
export const structure = {
  floorCost: 3,
  appealPerPoint: 0.005,
  maxAppealBonus: 0.05,
  zones: [{ size: 10, cost: 180, orders: 3 }, { size: 12, cost: 450, orders: 15 }],
  palettes: [
    { name: 'Terracotta', floor: ['#f4bd85', '#ffe4b7'], wall: ['#ffe8b6', '#ffdda8'] },
    { name: 'Sage', floor: ['#afc69c', '#dbe5bb'], wall: ['#e0ebc8', '#c9deb6'] },
    { name: 'Sunshine', floor: ['#edbd69', '#fff0ad'], wall: ['#fff0c0', '#ffe0a0'] },
  ],
} as const
export function rotatePoint(p: GridPoint, turns: Rotation): GridPoint {
  let { col, row } = p
  for (let i = 0; i < turns; i++) [col, row] = [-row, col]
  return { col, row }
}
export function geometry(id: PlaceableId, tile: GridPoint, rotation: Rotation) {
  const def = catalogue[id]
  const local: GridPoint[] = []
  for (let col = 0; col < def.width; col++)
    for (let row = 0; row < def.height; row++) local.push({ col, row })
  const adjacent: GridPoint[] = []
  for (const p of local) for (const [dc, dr] of [[-1,0],[1,0],[0,-1],[0,1]] as const) {
    const n = { col: p.col + dc, row: p.row + dr }
    if (!local.some((v) => v.col === n.col && v.row === n.row) &&
      !adjacent.some((v) => v.col === n.col && v.row === n.row)) adjacent.push(n)
  }
  const transform = (p: GridPoint) => {
    const r = rotatePoint(p, rotation)
    return { col: tile.col + r.col, row: tile.row + r.row }
  }
  return { footprint: local.map(transform), access: adjacent.map(transform) }
}
export function originalGeometry(kind: StationKind) { return layout[kind] }

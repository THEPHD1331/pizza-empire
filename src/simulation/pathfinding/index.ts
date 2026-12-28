import type { GridPoint, Route } from '../../models'
export interface Grid {
  size: number
  revision: number
  blocked: readonly GridPoint[]
}
export const same = (a: GridPoint, b: GridPoint) => a.col === b.col && a.row === b.row
const key = (a: GridPoint) => a.col + ',' + a.row
const distance = (a: GridPoint, b: GridPoint) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row)

// Cardinal moves, unit edges and a consistent Manhattan heuristic. Stable insertion order breaks ties.
export function findRoute(grid: Grid, start: GridPoint, goal: GridPoint): Route | null {
  const blocked = new Set(grid.blocked.map(key))
  const valid = (p: GridPoint) =>
    [p.col, p.row].every((n) => Number.isInteger(n) && n >= 0 && n < grid.size) && !blocked.has(key(p))
  if (!valid(start) || !valid(goal)) return null
  const open = [{ tile: start, g: 0, f: distance(start, goal) }]
  const best = new Map([[key(start), 0]])
  const parent = new Map<string, GridPoint>()
  while (open.length) {
    open.sort((a, b) => a.f - b.f || b.g - a.g)
    const { tile, g } = open.shift()!
    if (best.get(key(tile)) !== g) continue
    if (same(tile, goal)) {
      const steps: GridPoint[] = []
      for (let p = tile; !same(p, start); p = parent.get(key(p))!) steps.push({ ...p })
      return { revision: grid.revision, goal: { ...goal }, steps: steps.reverse() }
    }
    for (const [dc, dr] of [
      [-1, 0],
      [0, -1],
      [1, 0],
      [0, 1],
    ] as const) {
      const next = { col: tile.col + dc, row: tile.row + dr }
      if (!valid(next) || (best.get(key(next)) ?? Infinity) <= g + 1) continue
      best.set(key(next), g + 1)
      parent.set(key(next), tile)
      open.push({ tile: next, g: g + 1, f: g + 1 + distance(next, goal) })
    }
  }
  return null
}
export function routeFor(grid: Grid, start: GridPoint, target: GridPoint | null, route: Route | null) {
  if (!target) return null
  if (route && route.revision === grid.revision && same(route.goal, target)) return route
  return findRoute(grid, start, target)
}

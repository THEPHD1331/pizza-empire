import { catalogue, geometry, type PlaceableId } from '../../config/construction/catalogue'
import type { GameView, GridPoint, Player, WorldPoint } from '../../models'
import { movement, upgrades } from '../../config/player'
import { tickMs } from './clock'

export function obstacles(view: GameView) {
  return [...view.restaurant.plants, ...view.stations.flatMap((s) => s.footprint), ...view.tables.map((t) => t.tile),
    ...view.construction.objects.flatMap((o) => o.definition in catalogue && catalogue[o.definition as PlaceableId].factory === 'decor'
      ? geometry(o.definition as PlaceableId, o.tile, o.rotation).footprint : [])]
}

export function walkable({ x, y }: WorldPoint, size: number, blocked: readonly GridPoint[]) {
  const margin = 0.5 - movement.radius
  return (
    x >= -margin &&
    y >= -margin &&
    x <= size - 1 + margin &&
    y <= size - 1 + margin &&
    !blocked.some((t) => Math.abs(x - t.col) < 1 - margin && Math.abs(y - t.row) < 1 - margin)
  )
}

const dt = tickMs / 1000
export function move(player: Player, input: WorldPoint, size: number, blocked: readonly GridPoint[]) {
  const { velocity: v, position: p } = player
  const speed = upgrades.speed.values[player.levels.speed]! / Math.max(1, Math.hypot(input.x, input.y))
  const dx = input.x * speed - v.x,
    dy = input.y * speed - v.y
  const rate = input.x || input.y ? movement.acceleration : movement.braking
  const fraction = Math.min(1, (rate * dt) / (Math.hypot(dx, dy) || 1))
  v.x += dx * fraction
  v.y += dy * fraction
  // Short steps prevent tunneling. Resolve axes independently to slide along walls.
  const steps = Math.max(1, Math.ceil((Math.hypot(v.x, v.y) * dt) / movement.radius))
  for (let i = 0; i < steps; i++) {
    for (const axis of ['x', 'y'] as const) {
      if (!v[axis]) continue
      const next = p[axis] + (v[axis] * dt) / steps
      if (walkable({ ...p, [axis]: next }, size, blocked)) p[axis] = next
      else v[axis] = 0
    }
  }
}

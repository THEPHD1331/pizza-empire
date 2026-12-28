import type { GridPoint, WorldPoint } from '../../models'
import { center, halfHeight, halfWidth } from '../rendering/paint'

export type Camera = { origin: WorldPoint; scale: number }
export function project(pos: WorldPoint, camera: Camera) {
  const local = center(pos.x, pos.y)
  return { x: camera.origin.x + local.x * camera.scale, y: camera.origin.y + local.y * camera.scale }
}

export function unproject(pixel: WorldPoint, camera: Camera) {
  const difference = (pixel.x - camera.origin.x) / camera.scale / halfWidth
  const sum = (pixel.y - camera.origin.y) / camera.scale / halfHeight - 1
  return { x: (sum + difference) / 2, y: (sum - difference) / 2 }
}

export function screenTile(pixel: WorldPoint, camera: Camera): GridPoint {
  const { x, y } = unproject(pixel, camera)
  return { col: Math.floor(x + 0.5), row: Math.floor(y + 0.5) }
}

export function framing(w: number, h: number, position: WorldPoint, zoom: number, size = 8): Camera {
  const ratio = size / 8
  const fit = Math.max(0.01, Math.min(w / (1000 * ratio), h / (900 * ratio), (h - 78) / (720 * ratio)))
  const scale = fit * zoom
  const foot = center(position.x, position.y)
  const weight = Math.min(1, 0.14 + Math.max(0, zoom - 1) * 1.15)
  return {
    scale,
    origin: {
      x: w / 2 - foot.x * scale * weight,
      y: h * 0.465 - 141 * scale - (foot.y - 252) * scale * weight,
    },
  }
}

export function follow(camera: Camera, goal: Camera, delta: number) {
  const alpha = 1 - Math.exp(-Math.max(0, delta) / 110)
  camera.scale += (goal.scale - camera.scale) * alpha
  camera.origin.x += (goal.origin.x - camera.origin.x) * alpha
  camera.origin.y += (goal.origin.y - camera.origin.y) * alpha
}

// Each prop is rectangular. Compare against its footprint instead of its sprite center.
export function inFront(foot: WorldPoint, footprint: readonly GridPoint[]) {
  const left = Math.min(...footprint.map((p) => p.col)) - 0.5
  const right = Math.max(...footprint.map((p) => p.col)) + 0.5
  const back = Math.min(...footprint.map((p) => p.row)) - 0.5
  const front = Math.max(...footprint.map((p) => p.row)) + 0.5
  if (foot.x < left || foot.y < back) return false
  return foot.x > right || foot.y > front
}

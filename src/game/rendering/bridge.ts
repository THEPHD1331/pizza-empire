import type { Simulation } from '../../simulation/core/simulation'
import { target, goal } from '../../simulation/core/interactions'
export function renderBridge(simulation: Simulation, afterFrame: () => void, zoom = () => 1) {
  return {
    room: simulation.snapshot(),
    layout: () => simulation.select((view) => view),
    advance(deltaMs: number) {
      const time = simulation.frame(deltaMs)
      afterFrame()
      return simulation.select((view) => ({
        time,
        stations: view.stations,
        tables: view.tables,
        size: view.restaurant.size,
        revision: view.gridRevision, palette: view.construction.palette,
        guests: simulation.guests(),
        workers: simulation.workers(),
        position: simulation.interpolated(),
        running: view.mode === 'running',
        zoom: zoom(),
        velocity: view.player.velocity,
        until: view.player.nextActionTick,
        items: view.player.inventory.slots,
        target: target(view)?.id,
        goal: goal(view),
      }))
    },
  }
}
export type Bridge = ReturnType<typeof renderBridge>

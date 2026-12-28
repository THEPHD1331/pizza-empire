import type { UpgradeId } from '../config/player'
import type { Mode, ItemId, PizzaId, Transaction } from '../models'

export type SimulationEvent = Readonly<
  | { type: 'itemTransferred'; from: string; to: string; item: ItemId }
  | { type: 'productionCompleted'; stationId: string; item: PizzaId }
  | { type: 'sale'; pizza: PizzaId; transaction: Readonly<Transaction> }
  | { type: 'upgrade'; upgrade: UpgradeId; level: number }
  | { type: 'modeChanged'; mode: Mode }
  | { type: 'feedback'; mode: Mode; message: string; success: boolean }
>
type Listener = (event: SimulationEvent) => void

export function eventBus() {
  const listeners = new Set<Listener>()
  return {
    subscribe(listener: Listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    publish(event: SimulationEvent) {
      for (const listener of [...listeners]) listener(event)
    },
  }
}

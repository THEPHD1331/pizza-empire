import { advanceCustomers } from '../customers'
import { allocate } from '../orders'
import { eventBus } from '../../events/bus'
import type { GameView, Mode, WorldPoint } from '../../models'
import { FixedClock } from './clock'
import { initialState } from './initial'
import { move, obstacles } from './movement'
import { interact, type Interaction } from './interactions'

import { advanceProduction } from '../production'
import { manage, type Management } from '../economy/management'
import { manageWorkforce, type WorkforceCommand } from '../workforce/management'
import { advanceWorkforce } from '../workforce/scheduler'
import { tableAction } from '../dining'
import { editorObjects } from '../construction/editor'
import { construct, type BuildCommand } from '../construction'

const transitions = {
  start: ['ready', 'running'],
  pause: ['running', 'paused'],
  resume: ['paused', 'running'],
  enterBuild: ['running', 'building'],
  exitBuild: ['building', 'running'],
} as const satisfies Record<string, [Mode, Mode]>

export type Command =
  { type: keyof typeof transitions } | { type: 'move'; x: number; y: number } | { type: 'table'; tableId: string; action: 'clean' | 'pay' } | Interaction | Management | WorkforceCommand | BuildCommand

export function createSimulation(makeInitialState: () => ReturnType<typeof initialState> = initialState) {
  const clock = new FixedClock()
  const events = eventBus()
  const state = makeInitialState()
  let blocked = obstacles(state)
  let revision = state.gridRevision
  let input: WorldPoint = { x: 0, y: 0 }
  let previous = { ...state.player.position }

  function dispatch(command: Command): boolean {
    if (!command || typeof command.type !== 'string') return false
    if (['buy', 'refill', 'recover', 'selectRecipe'].includes(command.type)) return false
    if (command.type === 'placeObject' || command.type === 'editObject' || command.type === 'removeObject' ||
      command.type === 'expandZone' || command.type === 'paintFloor' || command.type === 'customize') {
      const result = construct(state, command)
      if (result.success) result.events?.forEach(events.publish)
      events.publish({ type: 'feedback', mode: state.mode, success: result.success, message: result.message })
      return result.success
    }
    if (command.type === 'move') {
      if (
        state.mode !== 'running' ||
        ![command.x, command.y].every((n) => Number.isFinite(n) && Math.abs(n) <= 1)
      )
        return false
      input = { x: command.x, y: command.y }
      return true
    }
    if (
      command.type === 'interact' ||
      command.type === 'selectRecipe' ||
      command.type === 'buy' ||
      command.type === 'refill' ||
      command.type === 'recover' ||
      command.type === 'upgrade' ||
      command.type === 'table' ||
      command.type === 'expand' || command.type === 'automate' || command.type === 'placeTable' || command.type === 'moveTable' || command.type === 'sellTable' ||
      command.type === 'hire' || command.type === 'dismiss' || command.type === 'train' ||
      command.type === 'assign' || command.type === 'priority' || command.type === 'recoverItem'
    ) {
      if (state.mode !== 'running') return false
      const result = command.type === 'expand' || command.type === 'automate' || command.type === 'placeTable' || command.type === 'moveTable' || command.type === 'sellTable'
        ? construct(state, command) : command.type === 'table' ? tableAction(state, command.tableId, command.action)
        : command.type === 'interact' ? interact(state, command)
        : command.type === 'hire' || command.type === 'dismiss' || command.type === 'train' ||
          command.type === 'assign' || command.type === 'priority' || command.type === 'recoverItem'
          ? manageWorkforce(state, command) : manage(state, command)
      if (result.success) {
        allocate(state)
        result.events?.forEach(events.publish)
      }
      events.publish({
        type: 'feedback',
        mode: state.mode,
        success: result.success,
        message: result.message,
      })
      return result.success
    }
    if (!Object.hasOwn(transitions, command.type)) return false
    const [from, to] = transitions[command.type]
    if (state.mode !== from) return false
    if (to === 'paused' || to === 'building') {
      input = { x: 0, y: 0 }
      state.player.velocity = { x: 0, y: 0 }
    }
    state.mode = to
    events.publish({ type: 'modeChanged', mode: to })
    return true
  }

  const lastPositions = new Map<string, WorldPoint>()
  const lastWorkers = new Map<string, WorldPoint>()
  function frame(deltaMs: number) {
    if (revision !== state.gridRevision) {
      blocked = obstacles(state)
      revision = state.gridRevision
    }
    if (state.mode === 'running') {
      const ticks = clock.consume(deltaMs)
      for (let i = 0; i < ticks; i++) {
        previous = { ...state.player.position }
        move(state.player, input, state.restaurant.size, blocked)
        state.tick++
        lastPositions.clear()
        for (const guest of state.customers) lastPositions.set(guest.id, { ...guest.position })
        lastWorkers.clear()
        for (const worker of state.employees) lastWorkers.set(worker.id, { ...worker.position })
        advanceCustomers(state)
        advanceProduction(state, (event) => {
          allocate(state)
          events.publish(event)
        })
        advanceWorkforce(state, events.publish)
      }
    }
    return state.tick + clock.fraction
  }

  function interpolated() {
    const { position } = state.player
    return {
      x: previous.x + (position.x - previous.x) * clock.fraction,
      y: previous.y + (position.y - previous.y) * clock.fraction,
    }
  }

  return {
    dispatch,
    buildObjects: () => editorObjects(state),
    previewBuild: (command: BuildCommand) => {
      const copy = structuredClone(state)
      return construct(copy, command)
    },
    frame,
    interpolated,
    workers: () => state.employees.map((worker) => {
      const prev = lastWorkers.get(worker.id) ?? worker.position
      const dx = worker.position.x - prev.x, dy = worker.position.y - prev.y
      return {
        id: worker.id, role: worker.role, state: worker.state,
        items: worker.inventory.slots.map((s) => ({ ...s })),
        walking: dx !== 0 || dy !== 0,
        position: { x: prev.x + dx * clock.fraction, y: prev.y + dy * clock.fraction },
      }
    }),
    guests: () =>
      state.customers.map((c) => {
        const prev = lastPositions.get(c.id) ?? c.position
        const dx = c.position.x - prev.x,
          dy = c.position.y - prev.y
        return {
          id: c.id,
          archetype: c.archetype,
          state: c.state,
          satisfaction: c.satisfaction,
          patience: Math.max(0, 1 - (state.tick - c.arrived) / c.patience),
          walking: dx !== 0 || dy !== 0,
          position: { x: prev.x + dx * clock.fraction, y: prev.y + dy * clock.fraction },
        }
      }),
    select: <T>(selector: (view: GameView) => T): T => selector(state),
    snapshot: () => structuredClone(state),
    subscribe: events.subscribe,
  }
}
export type Simulation = ReturnType<typeof createSimulation>

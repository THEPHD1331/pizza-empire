import { describe, expect, it } from 'vitest'
import { createSimulation, type Command } from '../../src/simulation/core/simulation'
import { createHud } from '../../src/store/hud'

describe('simulation', () => {
  it('owns an independent, plain starter snapshot for each session', () => {
    const sim = createSimulation()
    const save = sim.snapshot()
    expect(save.restaurant.coins).toBe(150)
    expect(save.player.inventory).toEqual({ capacity: 3, slots: [] })
    expect(save.employees).toEqual([])
    expect(save.stations.map((s) => s.kind).sort()).toEqual(['counter', 'oven', 'prep', 'store'])
    expect([save.player, ...save.stations].every((s) => s.restaurantId === save.restaurant.id)).toBe(
      true,
    )
    expect(JSON.parse(JSON.stringify(save))).toEqual(save)
    save.restaurant.coins = -1
    save.stations.length = 0
    expect(sim.snapshot()).toEqual(createSimulation().snapshot())
  })

  it('advances the same fixed ticks across different frame partitions', () => {
    function run(frames: number[]) {
      const sim = createSimulation()
      sim.dispatch({ type: 'start' })
      frames.forEach(sim.frame)
      return sim.snapshot()
    }
    expect(run([100, 200, 201]).tick).toBe(10)
    expect(run([100, 200, 201])).toEqual(run([250, 1, 150, 100]))
    expect(run([49]).tick).toBe(0)
    expect(run([49, 1]).tick).toBe(1)
  })

  it('drops invalid deltas and clamps a long frame to five ticks', () => {
    const sim = createSimulation()
    sim.dispatch({ type: 'start' })
    for (const delta of [NaN, Infinity, -30, 0]) expect(sim.frame(delta)).toBe(0)
    expect(sim.frame(10000)).toBe(5)
  })

  it('ignores time before start and during pause without losing the fractional tick', () => {
    const sim = createSimulation()
    expect(sim.frame(200)).toBe(0)
    sim.dispatch({ type: 'start' })
    expect(sim.frame(75)).toBe(1.5)
    sim.dispatch({ type: 'pause' })
    expect(sim.frame(200)).toBe(1.5)
    sim.dispatch({ type: 'resume' })
    expect(sim.frame(25)).toBe(2)
  })

  it('rejects invalid commands atomically and publishes accepted changes once', () => {
    const sim = createSimulation()
    const events: string[] = []
    const remove = sim.subscribe((event) => {
      if (event.type === 'modeChanged') events.push(event.mode)
    })
    for (const type of ['pause', 'resume', 'toString', 'bogus']) {
      expect(sim.dispatch({ type } as Command)).toBe(false)
    }
    expect(sim.snapshot().mode).toBe('ready')
    expect(sim.dispatch({ type: 'start' })).toBe(true)
    expect(sim.dispatch({ type: 'start' })).toBe(false)
    expect(sim.dispatch({ type: 'pause' })).toBe(true)
    remove()
    sim.dispatch({ type: 'resume' })
    expect(events).toEqual(['running', 'paused'])
  })

  it('publishes only selected HUD changes and disconnects listeners', () => {
    const sim = createSimulation()
    const hud = createHud(sim)
    const disconnect = hud.connect()
    let changes = 0
    hud.read.subscribe(() => changes++)
    sim.dispatch({ type: 'start' })
    for (let i = 0; i < 100; i++) {
      sim.frame(10)
      hud.afterFrame()
    }
    expect(hud.read.getState().seconds).toBe(1)
    expect(changes).toBe(2)
    disconnect()
    sim.dispatch({ type: 'pause' })
    expect(changes).toBe(2)
  })
})

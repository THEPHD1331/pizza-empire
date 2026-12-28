import type { Simulation } from '../../simulation/core/simulation'
import { prompt, type Interaction } from '../../simulation/core/interactions'

const directions: Record<string, [number, number]> = {
  KeyW: [0, -1],
  KeyA: [-1, 0],
  KeyS: [0, 1],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

export function controls(sim: Simulation) {
  const keys = new Set<string>()
  let repeat: Interaction | null = null
  let stick = { x: 0, y: 0 }
  let auto = true
  let zoom = 1
  function adjust(delta: number) {
    zoom = Math.min(1.75, Math.max(0.85, Math.round((zoom + delta) * 100) / 100))
  }
  function drive() {
    let { x, y } = stick
    for (const code of keys) {
      const dir = directions[code]!
      x += dir[0]
      y += dir[1]
    }
    // Rotate the input compass into logical grid axes and normalize diagonals.
    const scale = Math.max(Math.SQRT2, Math.hypot(x + y, y - x))
    sim.dispatch({ type: 'move', x: (x + y) / scale, y: (y - x) / scale })
  }
  function release() {
    repeat = null
  }
  function stop() {
    keys.clear()
    release()
    stick = { x: 0, y: 0 }
    drive()
  }
  function use(returnItem = false, hold = false) {
    const p = sim.select(prompt)
    const command: Interaction = {
      type: 'interact',
      stationId: p?.id ?? '',
      action: (returnItem ? p?.secondary : p?.action) ?? 'inspect',
      ...(p?.orderId ? { orderId: p.orderId } : {}),
      ...(p?.pizza ? { pizza: p.pizza } : {}),
    }
    release()
    if (sim.dispatch(command) && auto && hold && (command.action === 'put' || command.action === 'take'))
      repeat = command
  }
  function tick() {
    if (!repeat) return
    const p = sim.select(prompt)
    if (p?.id !== repeat.stationId || p.action !== repeat.action) {
      release()
      return
    }
    if (sim.select((s) => s.tick >= s.player.nextActionTick) && !sim.dispatch(repeat)) release()
  }
  function connect() {
    const reset = sim.subscribe((event) => {
      if (event.type === 'modeChanged') stop()
    })
    function down(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      if (e.code === 'Escape' && !e.repeat) sim.dispatch({ type: 'pause' })
      if (!sim.select((s) => s.mode === 'running')) return
      if (Object.hasOwn(directions, e.code)) {
        e.preventDefault()
        if (!e.repeat) {
          keys.add(e.code)
          drive()
        }
      } else if (!e.repeat) {
        if (e.code === 'KeyE') use(false, true)
        if (e.code === 'KeyR' && sim.select(prompt)?.secondary) use(true)
        if (e.code === 'Equal' || e.code === 'NumpadAdd') adjust(0.15)
        if (e.code === 'Minus' || e.code === 'NumpadSubtract') adjust(-0.15)
      }
    }
    function up(e: KeyboardEvent) {
      if (keys.delete(e.code)) drive()
      if (e.code === 'KeyE') release()
    }
    function blur() {
      stop()
      sim.dispatch({ type: 'pause' })
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      reset()
      stop()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }
  return {
    stop,
    use,
    release,
    connect,
    tick,
    adjust,
    getZoom: () => zoom,
    setAuto: (value: boolean) => {
      auto = value
      release()
    },
    joystick: (x: number, y: number) => {
      stick = { x, y }
      drive()
    },
  }
}
export type Controls = ReturnType<typeof controls>

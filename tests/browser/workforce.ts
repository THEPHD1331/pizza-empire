import { mount } from '../../src/game/mount'
import { renderBridge } from '../../src/game/rendering/bridge'
import { createSimulation } from '../../src/simulation/core/simulation'
import { initialState } from '../../src/simulation/core/initial'
import { roles } from '../../src/config/employees'

// A separate browser fixture starts at the workforce milestone.
const sim = createSimulation(() => {
  const state = initialState()
  state.progression.fulfilledOrders = document.body.dataset.dining ? 12 : 6
  if (document.body.dataset.dining) state.restaurant.coins = 1000
  if (document.body.dataset.build) {
    state.progression.fulfilledOrders = 3
    state.restaurant.coins = 500
  }
  return state
})
sim.dispatch({ type: 'start' })
const host = document.createElement('div')
host.style.cssText = 'width:100%;height:600px;position:relative'
document.body.append(host)
const status = document.createElement('output')
document.body.append(status)
if (document.body.dataset.build) {
  for (const [label, action] of [
    ['Expand', () => sim.dispatch({ type: 'expand', revision: sim.select((v) => v.gridRevision) })],
    ['Place table', () => sim.dispatch({ type: 'placeTable', tile: { col: 8, row: 8 }, revision: sim.select((v) => v.gridRevision) })],
  ] as const) {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = () => { action() }
    document.body.append(button)
  }
}
for (const role of (document.body.dataset.dining ? Object.keys(roles).filter((r) => r !== 'inventory') : ['chef', 'cashier']) as (keyof typeof roles)[]) {
  const button = document.createElement('button')
  button.textContent = 'Hire ' + role
  button.onclick = () => {
    sim.dispatch({ type: 'hire', role, sequence: sim.select((v) => v.workforce.employeeSequence) })
    button.disabled = true
  }
  document.body.append(button)
}
let hold = 0
mount(host, renderBridge(sim, () => {
  // Advance extra fixed ticks to exercise a complete service without a long wall-clock wait.
  if (hold > 0) hold--
  else for (let i = 0; i < 12; i++) sim.frame(250)
  status.dataset.sales = String(sim.select((v) => v.progression.fulfilledOrders))
  status.dataset.size = String(sim.select((v) => v.restaurant.size))
  status.dataset.tables = String(sim.select((v) => v.tables.length))
  status.dataset.dine = String(sim.select((v) => v.dining.completed))
  status.dataset.cleaned = String(sim.select((v) => v.employees.find((e) => e.role === 'cleaner')?.experience ?? 0))
  if (!status.dataset.carrying && sim.select((v) => v.employees.some((e) => e.inventory.slots.length))) {
    status.dataset.carrying = 'true'
    hold = 45
  }
  status.textContent = sim.select((v) => v.employees.map((e) => e.role + ' ' + e.state).join(', '))
}))

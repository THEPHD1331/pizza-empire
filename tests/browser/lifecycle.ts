import { mount } from '../../src/game/mount'
import { renderBridge } from '../../src/game/rendering/bridge'
import { createSimulation } from '../../src/simulation/core/simulation'

const host = document.createElement('div')
host.style.height = '480px'
document.body.append(host)
const sim = createSimulation()
let dispose: (() => void) | undefined
const toggle = document.createElement('button')
toggle.textContent = 'Toggle canvas'
toggle.onclick = () => {
  if (dispose) {
    dispose()
    dispose = undefined
  } else {
    dispose = mount(
      host,
      renderBridge(sim, () => {}),
    )
  }
}
document.body.append(toggle)

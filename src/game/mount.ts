import Phaser from 'phaser'
import { Kitchen } from './scenes/Kitchen'
import type { Bridge } from './rendering/bridge'

export function mount(host: HTMLElement, bridge: Bridge) {
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: host,
    width: host.clientWidth,
    height: host.clientHeight,
    scale: { mode: Phaser.Scale.NONE },
    scene: new Kitchen(bridge),
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    banner: false,
  })
  const observer = new ResizeObserver(() => {
    if (game.isBooted && host.clientWidth && host.clientHeight) {
      game.scale.resize(host.clientWidth, host.clientHeight)
    }
  })
  observer.observe(host)
  return () => {
    observer.disconnect()
    game.canvas?.remove()
    game.destroy(true)
  }
}

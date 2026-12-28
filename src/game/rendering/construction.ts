import { catalogue, originalKinds, type DefinitionId, type Rotation } from '../../config/construction/catalogue'
import type { GridPoint } from '../../models'
import { paint, halfWidth, halfHeight, pizza, plant, ink, cream, type Context } from './paint'

export function drawBuiltObject(c: Context, definition: DefinitionId, rotation: Rotation, tile: GridPoint, footprint: readonly GridPoint[]) {
  const { at, box, path, oval, line, rect } = paint(c)
  const kind = definition in originalKinds ? originalKinds[definition as keyof typeof originalKinds] : catalogue[definition as keyof typeof catalogue].asset
  const colors = kind === 'oven' ? ['#ef9952','#b84d32','#873725'] :
    kind === 'prep' ? ['#ffd18c','#b96a38','#8e4930'] : ['#84bf91','#399168','#24644d']
  for (const p of [...footprint].sort((a,b) => a.col+a.row-b.col-b.row)) {
    const x = ((p.col-tile.col)-(p.row-tile.row))*halfWidth
    const y = ((p.col-tile.col)+(p.row-tile.row))*halfHeight
    at(x,y,() => {
      path([0,-27,54,0,0,27,-54,0], '#704a3030')
      if (kind === 'wall') {
        box(90,35,80,'#e5a45c','#d88b4b','#a95b37')
        line([-35,-43,12,-20], '#f8c883', 3); return
      }
      if (kind === 'plant') { plant(c, 0.8); return }
      if (kind === 'light') {
        oval(0,0,20,9,'#a36a3c',ink); line([0,-3,0,-75],ink,6)
        oval(0,-77,24,12,'#ffdd76',ink); oval(0,-72,13,6,'#fff6b5'); return
      }
      if (kind === 'sign') {
        box(35,30,12,'#e9aa61','#ae673d','#874932')
        line([0,-8,0,-65],ink,5); rect(-30,-88,60,35,5,'#28634e',ink)
        at(0,-70,() => pizza(c),0.65); return
      }
      const height = kind === 'oven' ? 55 : 37
      box(64,48,height,colors[0]!,colors[1]!,colors[2]!)
      if (kind === 'oven') {
        at(-10,-27,() => { rect(-19,-17,38,26,12,'#773321',ink); oval(0,3,9,4,'#ff9e35') },1,0.5)
      } else if (['counter','pickup','storage','packaging'].includes(kind)) {
        at(0,-height,() => pizza(c),0.55)
      } else {
        line([-20,-height,15,-height+8],cream,3)
      }
      // The small marker identifies the interaction side after rotation.
      const marks = [[0,19],[-35,0],[0,-19],[35,0]] as const
      const m = marks[rotation]!
      oval(m[0],m[1],4,2,'#fff2a6',ink,1)
    })
  }
}

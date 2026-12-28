import { paint, ink, type Context } from './paint'
import { archetypes, type Archetype } from '../../config/customers'

export function drawGuest(c: Context, kind: Archetype, variant: number, step: number) {
  const { oval, rect, line, path } = paint(c)
  const shirt = kind === 'regular' ? ['#218f87', '#e56d36', '#5874c0'][variant]! : archetypes[kind].color
  const skin = ['#ffc08e', '#b87249', '#f5a373'][variant]!
  const hair = ['#57342c', '#382430', '#873e27'][variant]!
  for (const side of [-1, 1]) {
    const dx = side * (10 + step * 4),
      lift = Math.max(0, side * step) * 6
    rect(dx - 7, -23 - lift, 14, 19, 5, '#364964', ink, 2)
    oval(dx, -5 - lift, 10, 5, '#fff5d9', ink, 2)
    oval(side * 19, -23 + side * step * 4, 7, 9, skin, ink, 2)
  }
  rect(-18, -42, 36, 26, 8, shirt, ink, 2.5)
  line([-13, -22, 13, -22], '#ffffff8c', 3)
  path([-9, -38, 0, -29, 9, -38], '#fff5d9', ink, 1.6)
  oval(0, -57, 25, 26, hair, ink, 2)
  if (variant === 1) oval(10, -80, 13, 10, hair, ink, 2)
  for (const side of [-1, 1]) oval(22 * side, -51, 6, 7, skin, ink, 2)
  rect(-21, -71, 42, 36, 15, skin, ink, 2.5)
  for (const side of [-1, 1]) {
    oval(side * 9, -53, 3, 4.5, '#382120')
    oval(side * 9 - 1, -55, 1, 1, 'white')
    oval(side * 14, -46, 4, 2, '#d854526b')
    if (kind === 'office' || kind === 'critic') rect(side * 9 - 8, -60, 16, 13, 5, '#fff2', '#452d28', 2)
  }
  line([-4, -45, 0, -43, 4, -45], ink, 2)
  oval(-8, -71, 16, 8, hair, '', 0, -0.29)
  oval(13, -69, 10, 7, hair, '', 0, 0.35)
  if (variant === 0 || kind === 'critic') {
    oval(0, -76, 23, 11, shirt, ink, 2)
    oval(-7, -72, 22, 5, '#ffd15f', ink, 2)
  }
}

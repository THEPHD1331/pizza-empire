import { paint, ink, red, type Context } from './paint'
import type { Role } from '../../models'

export function drawChef(c: Context, stride = 0, carrying = false, role?: Role) {
  const { oval, rect, path, line } = paint(c)
  const hair = role === 'chef' ? '#392927' : '#54291f',
    skin = role === 'chef' ? '#c98358' : role === 'cashier' ? '#e7a573' : '#ffbd82',
    white = '#fffdf1'
  for (const side of [-1, 1]) {
    oval(side * (11 + stride * 3), -6 - Math.max(0, side * stride) * 7, 11, 6, hair, '#412420')
    rect(side * 14 - 8, -33, 16, 24, 7, white, ink)
    oval(side * (carrying ? 25 : 20), carrying ? -20 : -15 + side * stride * 5, 7, 7, skin, ink)
  }
  rect(-17, -39, 34, 30, 8, white, ink)
  rect(-16, -21, 32, 11, 3, role === 'chef' ? '#287aa0' : role === 'cashier' ? '#d19028' : '#309066', ink, 2)
  const scarf = role === 'chef' ? '#267d9b' : role === 'cashier' ? '#45936b'
    : role === 'inventory' ? '#ad7034' : role === 'waiter' ? '#8257a3'
      : role === 'cleaner' ? '#258b91' : role === 'general' ? '#6273a8' : red
  path([-16, -35, 0, -26, 15, -36, 15, -27, 0, -22, -16, -27], scarf, ink, 2)
  path([-1, -25, -10, -15, 1, -16, 5, -24], scarf, ink, 2)
  oval(0, -54, 27, 26, hair, ink)
  oval(-25, -46, 7, 8, skin, ink)
  oval(25, -46, 7, 8, skin, ink)
  rect(-23, -69, 46, 39, 17, skin, ink)
  oval(0, -41, 20, 10, '#ffce94')
  for (const side of [-1, 1]) {
    oval(side * 10, -49, 3, 5, hair)
    oval(side * 10 - 1, -51, 1, 1.4, white)
    oval(side * 17, -42, 4, 2.5, '#fb8866')
    line([side * 7, -57, side * 13, -58], hair, 3)
    oval(side * 6, -38, 8, 4, hair, '', 0, side * 0.22)
  }
  oval(0, -42, 5, 4, '#f69561')
  if (role && role !== 'chef') {
    oval(0, -76, 25, 11, scarf, ink)
    oval(10, -70, 24, 5, '#eab454', ink, 2)
    return
  }
  // Toque
  rect(-26, -80, 52, 19, 5, '#e9e6d5', ink)
  for (const side of [-1, 1]) oval(side * 20, -83, 16, 15, white, ink)
  oval(0, -90, 20, 18, white, ink)
  rect(-24, -85, 48, 20, 5, role === 'chef' ? '#b9e7ef' : white)
  line([-13, -77, -11, -71], '#dedacb', 3)
  line([14, -78, 12, -71], '#dedacb', 3)
  line([-23, -66, 23, -66], role === 'chef' ? '#267d9b' : '#d2cab7', 3)
}

import { structure } from '../../config/construction/catalogue'
import type { GameView } from '../../models'
import { paint, center, ink, cream, red, halfWidth, type Context } from './paint'

function wall(c: Context, length: number, left: boolean, palette: number) {
  const { rect, at, path, line, oval } = paint(c)
  at(
    0,
    0,
    () => {
      rect(0, -178, length, 178, 1, structure.palettes[palette]!.wall[left ? 0 : 1], ink, 4)
      for (let i = 0; i < 45; i++) {
        const x = 10 + ((i * 115) % 390),
          y = -159 + ((i * 39) % 96)
        rect(x, y, 32, 11, 4, i % 2 ? '#ffca91' : '#ffeec4')
      }
      rect(0, -64, length, 64, 0, '#a3452f', ink)
      for (let i = 0; i < length - 5; i += 24) {
        rect(i, -59, 21, 52, 1, '#c85b37')
        line([i + 3, -54, i + 3, -12], '#e77849', 3)
      }
      rect(0, -69, length, 10, 2, '#ee9957', ink)
      rect(0, -10, length, 10, 1, '#783d2b', ink)
      rect(0, -187, length + 4, 19, 2, '#b95131', ink, 4)
      rect(length - 15, -172, 18, 174, 2, '#db7142', ink)
      line([length - 11, -169, length - 11, -5], '#f39d58', 4)
      if (left) {
        // Window and a striped, scalloped awning
        rect(224, -151, 169, 113, 6, '#ca6b37', ink)
        rect(232, -143, 153, 96, 2, '#9de2ee', ink, 2)
        for (let i = 0; i < 5; i++) oval(250 + i * 29, -73, 19, 20, '#78c85c')
        rect(233, -75, 151, 27, 1, '#a6da68')
        for (const x of [278, 332]) rect(x, -146, 7, 100, 0, cream, ink, 1)
        rect(229, -100, 158, 6, 0, cream, ink, 1)
        rect(215, -48, 187, 11, 3, '#ffaf58', ink)
        for (let i = 0; i < 9; i++) {
          const x = 205 + 22 * i,
            color = i % 2 ? cream : red
          rect(x, -137, 22, 26, 9, i % 2 ? '#ffde9f' : '#bf3021', ink, 2)
          path([x + 15, -172, x + 37, -172, x + 22, -127, x, -127], color)
        }
        line([205, -127, 220, -172, 418, -172, 403, -127, 205, -127], ink, 3)
      } else {
        rect(235, -157, 134, 90, 6, '#e79146', ink, 4)
        rect(242, -150, 120, 76, 3, '#285649', ink)
        c.fillStyle = cream
        c.font = 'bold 28px Fredoka, sans-serif'
        c.textAlign = 'center'
        c.fillText('PIZZA', 302, -117)
        for (const x of [267, 302, 337])
          oval(x, -96, 9, 9, x === 267 ? '#7dca54' : x === 302 ? cream : red)
        for (const x of [252, 352]) line([x, -131, x, -124], '#edc565', 3)
      }
    },
    left ? -1 : 1,
    left ? -0.5 : 0.5,
  )
  const sign = left ? -1 : 1
  at(
    0,
    0,
    () => {
      path(
        [0, -188, length + 4, length / 2 - 186, length - 11, length / 2 - 196, 0, -204],
        '#ffac67',
        ink,
      )
      path(
        [
          length + 4,
          length / 2 - 186,
          length + 19,
          length / 2 - 194,
          length + 19,
          length / 2 - 8,
          length + 4,
          length / 2,
        ],
        '#a4482e',
        ink,
      )
      path(
        [0, -188, length + 4, length / 2 - 186, length + 19, length / 2 - 194, 15, -196],
        '#ffb775',
        ink,
      )
    },
    sign,
  )
}

export function drawRoom(c: Context, view: GameView) {
  const { at, path, oval, line, box } = paint(c)
  const n = view.restaurant.size,
    size = n * halfWidth,
    mid = size / 2
  for (let i = 0; i < 6; i++) {
    const b = size + (6 - i) * 10
    path([0, mid + 46 - b / 2, b, mid + 46, 0, mid + 46 + b / 2, -b, mid + 46], '#436b3320')
  }
  at(0, mid + 42, () => box(size, size, 43, '#f3b260', '#ac4c2b', '#913a26'))
  for (const side of [-1, 1])
    at(
      0,
      0,
      () => {
        for (let i = 0; i < n * 2; i++) {
          const x = i * 28,
            y = size - x / 2
          path(
            [x + 1, y + 15, x + 27, y + 2, x + 27, y + 26, x + 1, y + 39],
            i % 3 ? '#d35e32' : '#e97940',
            ink,
            1.6,
          )
        }
        path([0, size, size, mid, size, mid + 15, 0, size + 15], '#ffb95f', ink, 4)
      },
      side,
    )
  for (let col = 0; col < n; col++)
    for (let row = 0; row < n; row++) {
      const { x, y } = center(col, row)
      at(x, y, () => {
        const palette = view.construction.floorTiles.find((p) => p.tile.col === col && p.tile.row === row)?.palette ?? view.construction.palette
        path([0, -28, 56, 0, 0, 28, -56, 0], structure.palettes[palette]!.floor[(row + col) % 2 ? 0 : 1], '#df9f66', 1.6)
        line([-50, 0, 0, -25, 50, 0], '#fff6d06b', 2)
        if ((row + 3 * col) % 5 === 0) line([-11, 8, -5, 11], '#d2915d55', 3)
      })
    }
  wall(c, size, true, view.construction.palette)
  wall(c, size, false, view.construction.palette)
  // Wall lights
  for (const side of [-1, 1]) {
    at(side * 405, 67, () => {
      line([0, -29, 0, -7], ink, 4)
      oval(0, 8, 11, 14, '#ffef91', ink)
      path([-21, 8, -10, -8, 10, -8, 21, 8], '#299266', ink)
      oval(0, 13, 6, 5, '#fffce5')
    })
  }
  const door = view.restaurant.entrance
  const foot = center(door.col, door.row)
  at(foot.x, foot.y, () => {
    for (let i = 2; i >= 0; i--) {
      const y = 32 + i * 13
      path([-70, y - 35, 0, y - 70, 70, y - 35, 70, y - 22, 0, y + 13, -70, y - 22], '#c56d38', ink, 2)
      path([-70, y - 35, 0, y - 70, 70, y - 35, 0, y], '#ffce83', ink, 2)
    }
    path([-66, 0, 0, -33, 66, 0, 0, 33], '#b23f26', ink)
    path([-57, 0, 0, -28, 57, 0, 0, 28], '', '#ffce83', 2)
    c.textAlign = 'center'
    c.font = '700 14px Fredoka, sans-serif'
    c.fillStyle = cream
    c.fillText('WELCOME', 0, 5)
  })
}

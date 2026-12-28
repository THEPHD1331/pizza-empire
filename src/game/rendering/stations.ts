import { paint, plant, pizza, ink, cream, red, type Context } from './paint'
import type { StationKind } from '../../models'

function pantry(c: Context) {
  const { at, box, rect, line } = paint(c)
  box(153, 44, 100, '#f9bc69', '#96502d', '#b56b3d')
  at(0, -76, () => {
    rect(-66, -48, 132, 54, 7, '#285649', ink, 4)
    c.fillStyle = cream
    c.font = '700 21px Fredoka, sans-serif'
    c.textAlign = 'center'
    c.save()
    c.scale(-1, 1)
    c.fillText('PIZZA', 0, -13)
    c.restore()
    line([-39, -5, 39, -5], '#f4b562', 2)
  })
}
function oven(c: Context) {
  const { at, rect, oval, box, line, path } = paint(c)
  box(143, 70, 60, '#ffc580', '#d37342', '#ac4930')
  at(
    -106,
    -18,
    () => {
      rect(13, -51, 117, 43, 9, '#4d241e', ink)
      for (let i = 0; i < 6; i++) {
        const x = 25 + i * 18,
          y = -19 - (i % 2) * 9
        oval(x, y, 10, 10, '#f1ad6a', ink, 2)
        oval(x, y, 5, 5, '#bc682d')
        oval(x, y, 2, 2, '#efc588')
      }
    },
    1,
    0.5,
  )
  at(0, -60, () => box(152, 78, 11, '#ffcb86', '#ffe2a2', '#e6914c'))
  at(21, -139, () => box(36, 31, 91, '#f89555', '#c45135', '#a93729'))
  at(21, -224, () => box(46, 40, 12, '#fbaf6f', '#e76a3d', '#a73b28'))
  // Vault and brick bands
  oval(0, -112, 83, 81, '#b63e2a', ink, 4)
  oval(-9, -122, 72, 68, '#e35433')
  oval(-22, -152, 45, 32, '#fa7341')
  c.save()
  c.beginPath()
  c.ellipse(0, -112, 81, 79, 0, 0, Math.PI * 2)
  c.clip()
  for (let i = 0; i < 6; i++) {
    const y = -178 + i * 24
    line([-82, y - 12, -45, y - 2, 0, y + 4, 46, y + 2, 85, y - 8], '#a73625', 3)
    for (let j = -2; j < 2; j++) {
      const x = j * 43 + (i % 2) * 21
      line([x, y + 4 - Math.abs(x) * 0.14, x + 4, y + 26 - Math.abs(x) * 0.14], '#a73625', 3)
    }
  }
  c.restore()
  // Arched mouth faces into the room.
  at(
    -29,
    -54,
    () => {
      rect(-66, -101, 132, 103, 48, '#943624', ink, 3)
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI + (i * Math.PI) / 10
        c.save()
        c.translate(55 * Math.cos(a), -39 + 55 * Math.sin(a))
        c.rotate(a)
        rect(-11, -8, 23, 16, 3, i % 2 ? '#ffcb88' : '#ffe2ad', ink, 2)
        c.restore()
      }
      for (const x of [-65, 45]) for (const y of [-33, -14]) rect(x, y, 20, 18, 2, '#ffc87c', ink, 2)
      c.beginPath()
      c.arc(0, -38, 44, Math.PI, 2 * Math.PI)
      c.lineTo(44, 0)
      c.lineTo(-44, 0)
      c.closePath()
      c.fillStyle = '#411d21'
      c.fill()
      oval(0, -14, 41, 13, '#c9441e')
      for (let i = -2; i <= 2; i++) {
        const x = i * 13,
          h = i === 0 ? 61 : i % 2 ? 36 : 27
        path(
          [x - 11, -14, x - 13, -h * 0.62, x - 5, -h * 0.5, x + 3, -h, x + 12, -22, x + 10, -10],
          '#ff7620',
        )
        path([x - 8, -12, x, -h * 0.67, x + 8, -13], '#ffed60')
      }
      oval(0, -8, 34, 6, '#ffb32e')
      line([-64, 1, 65, 1], ink, 4)
    },
    1,
    0.36,
  )
  at(-43, -43, () => box(146, 22, 9, '#ffe0a3', '#e9a659', '#bd592b'))
}

function prep(c: Context) {
  const { box, at, rect, oval, line } = paint(c)
  box(139, 61, 59, '#ffe6a5', '#df914a', '#b55e31')
  at(
    -100,
    -19.5,
    () => {
      for (const x of [6, 72]) {
        rect(x, -48, 60, 42, 3, '#f5b960', ink, 2)
        rect(x + 4, -43, 52, 32, 2, '#de873f')
        rect(x + 16, -41, 26, 5, 2, '#ffe29d', ink, 2)
      }
    },
    1,
    0.5,
  )
  at(0, -55, () => box(148, 70, 12, '#ffda92', '#ffb458', '#c77534'))
  at(-9, -73, () => box(75, 45, 4, '#f7af59', '#d18a45', '#af5b28'))
  oval(-13, -80, 26, 14, '#ebc48b', '#a76636', 2)
  oval(-13, -83, 25, 13, cream)
  oval(-21, -86, 9, 4, 'white')
  line([-65, -77, -14, -103], ink, 9)
  line([-65, -77, -14, -103], '#cf7738', 5)
  line([-57, -81, -22, -99], ink, 16)
  line([-57, -81, -22, -99], '#f9b14b', 12)
  line([-57, -83, -23, -100], '#ffdc88', 3)
  for (let i = 0; i < 3; i++) {
    const x = 19 + i * 25,
      y = -93 + i * 13
    rect(x - 14, y - 8, 28, 16, 7, cream, ink, 2)
    oval(x, y - 7, 15, 8, cream, ink, 2)
    oval(x, y - 8, 12, 6, [red, '#ffca40', '#62ad3f'][i]!)
    oval(x - 4, y - 11, 4, 3, '#ffffff90')
  }
}

function counter(c: Context) {
  const { box, at, rect, oval, line } = paint(c)
  box(193, 60, 68, '#f8ab62', '#298067', '#215c4e')
  at(
    -126,
    -33,
    () => {
      for (let i = 0; i < 12; i++) {
        const x = i * 16 + 4
        line([x, -56, x, -10], '#19654e', 3)
        line([x + 3, -56, x + 3, -10], '#429976', 2)
      }
      rect(0, -9, 192, 9, 1, '#e78d44', ink, 2)
      oval(96, -34, 33, 29, '#f4b353', ink)
      oval(96, -34, 29, 25, cream)
      at(96, -31, () => pizza(c), 0.77)
    },
    1,
    0.5,
  )
  at(0, -64, () => box(202, 69, 12, '#ffcf82', '#eb873e', '#c5612a'))
  at(-51, -101, () => {
    box(47, 33, 12, '#d7ddd1', '#63827d', '#384e4e')
    at(2, -11, () => box(38, 25, 19, '#fcf4d2', '#a0b8aa', '#759184'))
    at(
      -13,
      -21,
      () => {
        rect(-13, -12, 29, 12, 2, '#214c47', ink, 2)
        line([-5, -6, 10, -6], '#9afa80', 3)
        rect(-8, 3, 18, 4, 2, '#273639')
      },
      1,
      0.5,
    )
    rect(-5, -52, 19, 16, 2, cream, ink, 2)
    line([-1, -47, 9, -47], '#ccb694', 2)
  })
  at(24, -69, () => {
    oval(0, 0, 36, 18, cream, ink, 2)
    pizza(c)
  })
  at(81, -41, () => {
    oval(0, -1, 16, 8, '#872519', ink, 2)
    oval(0, -8, 12, 10, '#ffbf25', ink, 2)
    oval(-3, -10, 4, 4, '#fff784')
    rect(-4, -23, 8, 6, 2, '#ffe48b', ink, 2)
  })
}

export const stationArt: Record<StationKind, (c: Context) => void> = {
  store: pantry,
  oven,
  prep,
  counter,
}

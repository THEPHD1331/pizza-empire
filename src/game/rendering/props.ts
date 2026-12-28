import { ingredients, isIngredient } from '../../config/ingredients'
import { pizzaInfo } from '../../simulation/inventory'
import type { ItemId, StationKind, Recipe } from '../../models'
import { stationArt } from './stations'
import { paint, ink, cream, red, type Context } from './paint'

export function furniture(c: Context, kind: StationKind, active: boolean) {
  const { at, path } = paint(c)
  const flip = kind === 'counter' || kind === 'store'
  at(
    0,
    0,
    () => {
      path([-122, -22, -49, -58, 131, 26, 48, 67], '#7c3e2538')
      if (active) {
        c.shadowColor = '#fff67c'
        c.shadowBlur = 18
      }
      stationArt[kind](c)
    },
    flip ? -1 : 1,
  )
}

export function pie(c: Context, recipe: Recipe, baked: boolean) {
  const { oval } = paint(c)
  oval(0, 2, 30, 15, baked ? '#bc5824' : '#dfb77b', ink, 2)
  oval(0, -2, 30, 15, baked ? '#ffac44' : cream, ink, 2)
  oval(0, -2, 25, 12, red)
  oval(0, -2, 23, 10, baked ? '#ffdf67' : '#fff1c3')
  for (const [x, y] of [
    [0, -4],
    [14, -6],
    [-13, -6],
    [-10, 3],
    [9, 3],
  ] as const) {
    oval(x, y, 4, recipe.asset === 'basil' ? 2 : 3, recipe.accent, '', 0, x * 0.04)
  }
}
export function tray(c: Context, items: ItemId[]) {
  const { oval, rect, path, at } = paint(c)
  rect(-31, -3, 62, 9, 4, '#ca7335', ink, 2)
  oval(0, -4, 31, 7, '#ffda83', ink, 2)
  if (items.length === 1 && !isIngredient(items[0]!)) {
    const food = pizzaInfo(items[0]!)!
    at(0, -8, () => pie(c, food.recipe, food.stage === 'baked'))
    return
  }
  items.forEach((item, i) =>
    at((i - (items.length - 1) / 2) * Math.min(17, 46 / Math.max(1, items.length - 1)), -6, () => {
      if (!isIngredient(item)) {
        const food = pizzaInfo(item)!
        at(0, -7, () => pie(c, food.recipe, food.stage === 'baked'), 0.32)
        return
      }
      if (item === 'dough') {
        oval(0, -5, 10, 8, cream, ink, 2)
        oval(-3, -8, 4, 2, 'white')
      } else if (item === 'sauce') {
        rect(-7, -17, 14, 18, 3, red, ink, 2)
        rect(-7, -19, 14, 5, 1, '#49aa66', ink, 2)
        rect(-4, -11, 8, 6, 1, cream)
      } else if (item === 'cheese') {
        path([-9, 0, -9, -9, 7, -16, 9, 0], '#ffcd37', ink, 2)
        oval(3, -7, 2, 2, '#d37c17')
      } else {
        oval(0, -7, 8, 8, ingredients[item].color, ink, 2)
        oval(-2, -10, 3, 2, '#ffffff75')
      }
    }),
  )
}

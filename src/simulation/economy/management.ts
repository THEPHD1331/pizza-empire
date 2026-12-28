import { refillTarget } from '../../config/economy'
import { ingredients, ingredientIds, isIngredient, type IngredientId } from '../../config/ingredients'
import { upgrades, type UpgradeId } from '../../config/player'
import { recipes, requirements, starterRecipe } from '../../config/recipes'
import type { GameView, RecipeId, SaveSnapshot } from '../../models'
import type { SimulationEvent } from '../../events/bus'
import { add, units, count } from '../inventory'
import { stationFor } from '../production'
import { post } from './ledger'

export type Management =
  | { type: 'refill'; cost: number }
  | { type: 'buy'; item: IngredientId; quantity: number }
  | { type: 'upgrade'; upgrade: UpgradeId }
  | { type: 'selectRecipe'; recipe: RecipeId }
  | { type: 'recover' }

export type Outcome = { success: boolean; message: string; events?: SimulationEvent[] }
export const fail = (message: string): Outcome => ({ success: false, message })
export const ok = (message: string, ...events: SimulationEvent[]): Outcome => ({
  success: true,
  message,
  events,
})

export function owned(view: GameView, id: IngredientId) {
  return (
    units(view.player.inventory, id) +
    units(stationFor(view, 'store').inventory, id) +
    units(stationFor(view, 'prep').inventory, id) +
    units(view.workforce.recovery, id) +
    view.employees.reduce((n, e) => n + units(e.inventory, id), 0)
  )
}
// Refill starter supplies and any empty ingredient, including toppings.
// Count carried, staged and recovered units so they retain storage space.
export function refillQuote(view: GameView) {
  const starter = new Set(requirements(starterRecipe).map(([id]) => id))
  const lines = ingredientIds
    .filter((id) => starter.has(id) || owned(view, id) === 0)
    .map((id) => {
      const def = ingredients[id]
      const quantity = Math.max(0, Math.min(refillTarget, def.limit) - owned(view, id))
      return { id, quantity, cost: quantity * def.cost, name: def.name }
    })
    .filter((l) => l.quantity > 0)
  return { lines, cost: lines.reduce((sum, l) => sum + l.cost, 0) }
}
export function recoveryCost(view: GameView) {
  return requirements(starterRecipe).reduce(
    (sum, [id, n]) => sum + Math.max(0, n - owned(view, id)) * ingredients[id].cost,
    0,
  )
}
export function levelOf(view: GameView, key: UpgradeId) {
  return key === 'oven' ? stationFor(view, 'oven').level : view.player.levels[key]
}

export function manage(state: SaveSnapshot, c: Management): Outcome {
  if (state.mode !== 'running') return fail('Resume the kitchen first.')
  if (state.player.restaurantId !== state.restaurant.id) return fail('Wrong restaurant.')
  const store = state.stations.find((s) => s.kind === 'store' && s.restaurantId === state.restaurant.id)
  const prep = stationFor(state, 'prep')
  const oven = state.stations.find((s) => s.kind === 'oven' && s.restaurantId === state.restaurant.id)
  if (!store || !prep || !oven) return fail('Station unavailable.')
  if (c.type === 'selectRecipe') {
    if (!state.progression.unlockedRecipes.includes(c.recipe)) return fail('Recipe locked.')
    if (count(prep.inventory) || state.player.inventory.slots.some((s) => isIngredient(s.itemId)))
      return fail('Finish or return the current ingredients first.')
    state.selectedRecipe = c.recipe
    return ok(recipes[c.recipe].name + ' selected.')
  }
  if (c.type === 'refill') {
    const { lines, cost } = refillQuote(state)
    if (!cost || store.disabled) return fail('No refill available.')
    if (cost !== c.cost) return fail('Stock changed. Check the new price.')
    let next = store.inventory
    for (const line of lines) {
      const filled = add(next, line.id, line.quantity)
      if (!filled) return fail('No room for a refill.')
      next = filled
    }
    const description = 'Refill · ' + lines.map((l) => l.quantity + ' × ' + l.name).join(', ')
    if (!post(state, { type: 'stock', deltaCoins: -cost, description, relatedId: store.id }))
      return fail('Not enough coins.')
    store.inventory = next
    return ok('Stock refilled for ' + cost + ' coins')
  }
  if (c.type === 'buy') {
    if (
      typeof c.item !== 'string' ||
      !isIngredient(c.item) ||
      !Number.isSafeInteger(c.quantity) ||
      c.quantity < 1
    )
      return fail('Invalid stock request.')
    const def = ingredients[c.item]
    if (owned(state, c.item) + c.quantity > def.limit)
      return fail('Storage limit reached. Carried and staged units reserve space.')
    const next = add(store.inventory, c.item, c.quantity)
    if (!next || store.disabled) return fail('Storage unavailable.')
    const description = 'Bought ' + c.quantity + ' x ' + def.name
    if (
      !post(state, {
        type: 'stock',
        deltaCoins: -def.cost * c.quantity,
        description,
        relatedId: store.id,
      })
    )
      return fail('Not enough coins.')
    store.inventory = next
    return ok(description)
  }
  if (c.type === 'recover') {
    if (store.disabled) return fail('Storage unavailable.')
    if (recoveryCost(state) <= state.restaurant.coins)
      return fail('You can already make or afford a Margherita.')
    let next = store.inventory
    for (const [id, n] of requirements(starterRecipe)) {
      const deficit = n - owned(state, id)
      if (deficit <= 0) continue
      const filled = add(next, id, deficit)
      if (!filled) return fail('No room in storage.')
      next = filled
    }
    store.inventory = next
    return ok('Missing Margherita supplies added to storage.')
  }
  if (typeof c.upgrade !== 'string' || !Object.hasOwn(upgrades, c.upgrade))
    return fail('Unknown upgrade.')
  const key = c.upgrade,
    def = upgrades[key],
    level = levelOf(state, key)
  const cost = def.costs[level]
  if (cost === undefined) return fail('Maximum level reached.')
  const description = def.label + ' level ' + (level + 2)
  if (
    !post(state, {
      type: key === 'oven' ? 'equipmentUpgrade' : 'playerUpgrade',
      deltaCoins: -cost,
      description,
      relatedId: key === 'oven' ? oven.id : state.player.id,
    })
  )
    return fail('Not enough coins.')
  if (key === 'oven') {
    oven.level++
    oven.slotLimit = upgrades.oven.values[oven.level]!
  } else {
    state.player.levels[key]++
    if (key === 'capacity') state.player.inventory.capacity = def.values[level + 1]!
  }
  return ok(description, { type: 'upgrade', upgrade: key, level: level + 1 })
}

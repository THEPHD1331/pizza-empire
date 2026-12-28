import type { Inventory, ItemId, ReadonlyTree } from '../../models'
import { ingredients, isIngredient } from '../../config/ingredients'
import { recipes } from '../../config/recipes'
import type { RecipeId, PizzaId } from '../../models'

export function pizzaInfo(item: string) {
  const [stage, id, serial, ...rest] = item.split(':')
  if (
    (stage !== 'prepared' && stage !== 'baked') ||
    !id ||
    !Object.hasOwn(recipes, id) ||
    rest.length ||
    !serial ||
    !/^[1-9][0-9]*$/.test(serial) ||
    !Number.isSafeInteger(Number(serial))
  )
    return null
  return {
    stage,
    recipe: recipes[id as RecipeId],
    serial: Number(serial),
    item: item as PizzaId,
  } as const
}
export function itemLabel(id: ItemId) {
  if (isIngredient(id)) return ingredients[id].name
  const pizza = pizzaInfo(id)!
  return (pizza.stage === 'prepared' ? 'Prepared ' : 'Baked ') + pizza.recipe.name
}
export function units(bag: Stock, id: ItemId) {
  return bag.slots.find((s) => s.itemId === id)?.quantity ?? 0
}

type Stock = ReadonlyTree<Inventory>
const amount = (n: number) => Number.isSafeInteger(n) && n > 0
const known = (id: ItemId) => typeof id === 'string' && (isIngredient(id) || !!pizzaInfo(id))
export const count = (bag: Stock) => bag.slots.reduce((sum, s) => sum + s.quantity, 0)

export function valid(bag: Stock) {
  const ids = new Set<ItemId>()
  return (
    amount(bag.capacity) &&
    bag.slots.every(({ itemId, quantity }) => {
      if (
        !known(itemId) ||
        ids.has(itemId) ||
        (!isIngredient(itemId) && quantity !== 1) ||
        !amount(quantity)
      )
        return false
      ids.add(itemId)
      return true
    }) &&
    count(bag) <= bag.capacity
  )
}

export function add(bag: Stock, itemId: ItemId, quantity = 1): Inventory | null {
  if (!valid(bag) || !known(itemId) || !amount(quantity) || quantity > bag.capacity - count(bag))
    return null
  const slots = bag.slots.map((s) => ({ ...s }))
  const slot = slots.find((s) => s.itemId === itemId)
  if (!isIngredient(itemId) && (quantity !== 1 || slot)) return null
  if (slot) slot.quantity += quantity
  else slots.push({ itemId, quantity })
  return { capacity: bag.capacity, slots }
}

export function remove(bag: Stock, itemId: ItemId, quantity = 1): Inventory | null {
  if (!valid(bag) || !known(itemId) || !amount(quantity)) return null
  const current = bag.slots.find((s) => s.itemId === itemId)
  if (!current || current.quantity < quantity) return null
  const slots = bag.slots.map((s) => ({
    ...s,
    quantity: s.quantity - (s.itemId === itemId ? quantity : 0),
  }))
  return { capacity: bag.capacity, slots: slots.filter((s) => s.quantity > 0) }
}

// Both proposed inventories must be valid before the caller commits either one.
export function transfer(from: Stock, to: Stock, itemId: ItemId, quantity = 1) {
  if (from === to) return null
  const source = remove(from, itemId, quantity)
  const destination = add(to, itemId, quantity)
  return source && destination ? { source, destination } : null
}

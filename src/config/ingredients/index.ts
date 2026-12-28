function ingredient(name: string, cost: number, limit: number, asset: string, color: string) {
  return { name, cost, limit, asset, color }
}
export const ingredients = {
  dough: ingredient('Dough', 2, 12, 'dough', '#ffe6a8'),
  sauce: ingredient('Tomato sauce', 2, 12, 'sauce', '#d93c24'),
  cheese: ingredient('Cheese', 3, 16, 'cheese', '#ffc738'),
  mushroom: ingredient('Mushroom', 3, 8, 'mushroom', '#bb9266'),
  onion: ingredient('Onion', 2, 8, 'onion', '#be60b4'),
  capsicum: ingredient('Capsicum', 2, 8, 'capsicum', '#49984f'),
  pepperoni: ingredient('Pepperoni', 5, 8, 'pepperoni', '#bf3526'),
  paneer: ingredient('Paneer', 4, 8, 'paneer', '#fff2d5'),
}
export type IngredientId = keyof typeof ingredients
export const ingredientIds = Object.keys(ingredients) as IngredientId[]
export function isIngredient(id: string): id is IngredientId {
  return Object.hasOwn(ingredients, id)
}

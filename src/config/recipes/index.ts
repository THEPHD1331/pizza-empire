import type { Recipe, RecipeId } from '../../models'
import type { IngredientId } from '../ingredients'

export const recipes: Record<RecipeId, Recipe> = {
  margherita: {
    id: 'margherita', name: 'Pizza', ingredients: {},
    prepTicks: 40, bakeTicks: 80, price: 22, unlockSales: 0,
    quality: 1, asset: 'basil', accent: '#438c45',
  },
}
export const starterRecipe = recipes.margherita
export function requirements(recipe: Recipe) {
  return Object.entries(recipe.ingredients) as [IngredientId, number][]
}
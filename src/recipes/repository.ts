import { z } from 'zod'
import snapshot from './snapshot.json'
import snapshotTags from './tags.json'

const dto = z.object({
  id: z.number(), name: z.string(), ingredients: z.array(z.string()),
  instructions: z.array(z.string()), prepTimeMinutes: z.number(), cookTimeMinutes: z.number(),
  servings: z.number(), caloriesPerServing: z.number(), cuisine: z.string(),
  image: z.url(), tags: z.array(z.string()), mealType: z.array(z.string()),
})

const localPhotos = new Set([1, 2, 3, 4, 5, 6, 11])

function toRecipe(data: z.infer<typeof dto>) {
  return {
    id: data.id, name: data.name, ingredients: data.ingredients, steps: data.instructions,
    minutes: data.prepTimeMinutes + data.cookTimeMinutes, portions: data.servings,
    calories: data.caloriesPerServing, cuisine: data.cuisine, tags: data.tags, meals: data.mealType,
    photo: localPhotos.has(data.id) ? import.meta.env.BASE_URL + 'food/' + data.id + '.webp' : data.image,
  }
}

export type Recipe = ReturnType<typeof toRecipe>
export const starterRecipes = z.object({ recipes: z.array(dto) }).parse(snapshot).recipes.map(toRecipe)
export const starterTags = z.array(z.string()).parse(snapshotTags)

async function get(path: string, signal: AbortSignal) {
  const response = await fetch('https://dummyjson.com/recipes' + path, { signal })
  if (!response.ok) throw new Error(response.status === 404 ? 'Рецепт не знайдено.' : 'Сервіс рецептів тимчасово недоступний.')
  return response.json()
}

export const recipeRepository = {
  async list(signal: AbortSignal) {
    const payload = await get('?limit=0', signal)
    return z.object({ recipes: z.array(dto) }).parse(payload).recipes.map(toRecipe)
  },
  async detail(id: number, signal: AbortSignal) {
    return toRecipe(dto.parse(await get('/' + id, signal)))
  },
  async tags(signal: AbortSignal) {
    return z.array(z.string()).parse(await get('/tags', signal))
  },
}

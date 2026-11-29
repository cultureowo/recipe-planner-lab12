import { queryOptions, useQuery } from '@tanstack/react-query'
import { recipeRepository, starterRecipes, starterTags } from './repository'

export const recipesQuery = queryOptions({
  queryKey: ['recipes', 'catalog'],
  queryFn: ({ signal }) => recipeRepository.list(signal),
  initialData: starterRecipes,
  initialDataUpdatedAt: 0,
})

export function useTags() {
  return useQuery({
    queryKey: ['recipes', 'tags'],
    queryFn: ({ signal }) => recipeRepository.tags(signal),
    initialData: starterTags,
    initialDataUpdatedAt: 0,
  })
}

export function detailQuery(id: number, catalog = starterRecipes) {
  return queryOptions({
    queryKey: ['recipes', 'detail', id],
    queryFn: ({ signal }) => recipeRepository.detail(id, signal),
    initialData: () => catalog.find((recipe) => recipe.id === id),
    initialDataUpdatedAt: 0,
  })
}

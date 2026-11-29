import { Bookmark, Clock3, Flame } from 'lucide-react'
import { Link } from 'react-router'
import type { Recipe } from './repository'
import { usePreferences } from '../planner/store'
import { Photo } from '../shared/ui'

export function FavoriteButton({ recipe }: { recipe: Recipe }) {
  const { role, favorites, toggleFavorite } = usePreferences()
  const active = favorites.includes(recipe.id)
  return <button className="icon-button favorite-button" type="button"
    aria-label={'Зберегти в обране: ' + recipe.name} aria-pressed={active}
    disabled={role === 'guest'} onClick={() => toggleFavorite(recipe.id)}>
    <Bookmark size={20} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
  </button>
}

export function RecipeFacts({ recipe }: { recipe: Recipe }) {
  return <div className="recipe-facts">
    <span><Clock3 size={15} aria-hidden="true" />{recipe.minutes} хв</span>
    <span><Flame size={15} aria-hidden="true" />{recipe.calories} ккал / порція</span>
  </div>
}

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return <article className="recipe-card">
    <div className="recipe-card__photo">
      <Photo key={recipe.photo} src={recipe.photo} />
    </div>
    <FavoriteButton recipe={recipe} />
    <div className="recipe-card__body">
      <p className="eyebrow">{recipe.cuisine}</p>
      <h3><Link to={'/recipes/' + recipe.id}>{recipe.name}</Link></h3>
      <RecipeFacts recipe={recipe} />
    </div>
  </article>
}

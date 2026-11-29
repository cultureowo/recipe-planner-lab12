import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, UsersRound } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { MealDialog } from '../planner/MealDialog'
import { usePreferences } from '../planner/store'
import { ActionLink, Notice, Photo } from '../shared/ui'
import { detailQuery, recipesQuery } from './queries'
import { FavoriteButton, RecipeFacts } from './RecipeCard'

export function Detail() {
  const { id } = useParams()
  if (!id || !/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) < 1) {
    return <Notice error title="Некоректний номер рецепта."><ActionLink to="/">До каталогу</ActionLink></Notice>
  }
  return <RecipeDetail key={id} id={Number(id)} />
}

function RecipeDetail({ id }: { id: number }) {
  const client = useQueryClient()
  const query = useQuery(detailQuery(id, client.getQueryData(recipesQuery.queryKey)))
  const { role, setRole } = usePreferences()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const recipe = query.data

  if (!recipe) {
    if (query.isPaused) return <Notice title="Цей рецепт ще не збережено. Підключіться до мережі." />
    if (query.isPending) return <Notice title="Завантажуємо рецепт…" />
    return <Notice error title={query.error?.message ?? 'Не вдалося завантажити рецепт.'}>
      <button className="button button--text" onClick={() => void query.refetch()}>Повторити</button>
      <ActionLink to="/">До каталогу</ActionLink>
    </Notice>
  }

  return <article>
    <Link className="back-link" to="/"><ArrowLeft size={17} aria-hidden="true" />Усі рецепти</Link>
    {query.isError && <Notice error title="Не вдалося оновити рецепт. Показуємо збережену копію.">
      <button className="button button--text" onClick={() => void query.refetch()}>Повторити</button>
    </Notice>}
    <div className="detail">
      <Photo key={recipe.photo} src={recipe.photo} eager />
      <div className="detail__copy page-heading">
        <p className="eyebrow">{recipe.cuisine}</p>
        <h1 tabIndex={-1}>{recipe.name}</h1>
        <RecipeFacts recipe={recipe} />
        <p className="detail__servings"><UsersRound size={17} aria-hidden="true" />{recipe.portions} порції за рецептом</p>
        <div className="detail__actions">
          {role === 'planner' ? <button className="button button--primary" onClick={() => { setMessage(''); setOpen(true) }}>
            <Plus size={18} aria-hidden="true" />Додати в меню
          </button> : <button className="button button--primary"
            onClick={(event) => { setRole('planner'); event.currentTarget.blur(); document.querySelector<HTMLElement>('.detail h1')?.focus() }}>
            Увімкнути планувальник
          </button>}
          <FavoriteButton recipe={recipe} />
        </div>
        <div role="status">{message && <p className="success">{message} <Link to="/planner">Відкрити мій тиждень</Link></p>}</div>
      </div>
    </div>
    <div className="detail__method">
      <section className="ingredients" aria-labelledby="ingredients-title">
        <h2 id="ingredients-title">Інгредієнти</h2>
        {recipe.ingredients.map((name, index) => <label key={index}><input type="checkbox" />{name}</label>)}
      </section>
      <section aria-labelledby="steps-title">
        <h2 id="steps-title">Приготування</h2>
        <ol className="steps">{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
      </section>
    </div>
    {open && role === 'planner' && <MealDialog meal={{ recipeId: recipe.id, name: recipe.name, calories: recipe.calories }}
      close={() => setOpen(false)} saved={setMessage} />}
  </article>
}

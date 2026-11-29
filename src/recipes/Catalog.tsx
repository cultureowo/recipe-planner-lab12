import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, SlidersHorizontal } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { usePreferences } from '../planner/store'
import { ActionLink, Notice, Photo } from '../shared/ui'
import { recipesQuery, useTags } from './queries'
import { RecipeCard } from './RecipeCard'

const filtersSchema = z.object({
  q: z.string().trim().max(80, 'Введіть до 80 символів.'),
  tag: z.string(),
  meal: z.string(),
  sort: z.enum(['default', 'time', 'calories', 'name']),
})
type Filters = z.infer<typeof filtersSchema>
const meals = [['', 'Усі'], ['Breakfast', 'Сніданки'], ['Lunch', 'Обіди'], ['Dinner', 'Вечері'], ['Dessert', 'Десерти']]

function CatalogForm({ filters, tags, apply }: { filters: Filters; tags: string[]; apply: (filters: Filters) => void }) {
  const form = useForm<Filters>({ defaultValues: filters, resolver: zodResolver(filtersSchema) })
  const search = useRef<HTMLInputElement | null>(null)
  const { ref, ...query } = form.register('q')
  const error = form.formState.errors.q
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.key !== '/' && event.code !== 'Slash') || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
      if (event.target instanceof HTMLElement && event.target.closest('input, select, textarea, [contenteditable], dialog')) return
      event.preventDefault()
      search.current?.focus()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  return <form className="filters" role="search" aria-label="Фільтри рецептів" onSubmit={form.handleSubmit(apply)}>
    <label className="filters__search">
      <Search size={19} aria-hidden="true" />
      <span className="visually-hidden">Назва або інгредієнт</span>
      <input {...query} ref={(element) => { ref(element); search.current = element }} type="search"
        placeholder="Назва або інгредієнт" aria-keyshortcuts="Alt+/" aria-invalid={Boolean(error)}
        aria-describedby={error ? 'search-error' : undefined} />
      <kbd aria-hidden="true">Alt+/</kbd>
    </label>
    <label className="filters__select">
      <SlidersHorizontal size={16} aria-hidden="true" />
      <span className="visually-hidden">Тег рецепта</span>
      <select {...form.register('tag')}>
        <option value="">Усі теги</option>
        {filters.tag && !tags.includes(filters.tag) && <option>{filters.tag}</option>}
        {tags.map((tag) => <option key={tag}>{tag}</option>)}
      </select>
    </label>
    <label className="filters__select">
      <span className="visually-hidden">Сортування</span>
      <select {...form.register('sort')}>
        <option value="default">Порядок каталогу</option>
        <option value="time">Найшвидші</option>
        <option value="calories">Менше калорій</option>
        <option value="name">За назвою</option>
      </select>
    </label>
    <button className="button button--primary">Знайти</button>
    {error && <span id="search-error" className="meal-form__error">{error.message}</span>}
  </form>
}

export function Catalog() {
  const [params, setParams] = useSearchParams()
  const catalog = useQuery(recipesQuery)
  const tags = useTags()
  const q = params.get('q')?.slice(0, 80) ?? ''
  const tag = params.get('tag') ?? ''
  const meal = params.get('meal') ?? ''
  const ordering = filtersSchema.shape.sort.safeParse(params.get('sort'))
  const sort = ordering.success ? ordering.data : 'default'
  const filters = { q, tag, meal, sort }
  const items = (catalog.data ?? []).filter((recipe) =>
    (!meal || recipe.meals.includes(meal)) && (!tag || recipe.tags.includes(tag))
    && [recipe.name, ...recipe.ingredients].some((item) => item.toLowerCase().includes(q.toLowerCase())),
  )
  if (sort === 'time') items.sort((a, b) => a.minutes - b.minutes)
  if (sort === 'calories') items.sort((a, b) => a.calories - b.calories)
  if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name))
  const size = 6
  const pages = Math.max(1, Math.ceil(items.length / size))
  const requestedPage = Number(params.get('page') ?? 1)
  const page = Number.isSafeInteger(requestedPage) ? Math.min(Math.max(requestedPage, 1), pages) : 1

  function apply(next: Filters) {
    const search = new URLSearchParams()
    Object.entries(next).forEach(([key, value]) => {
      if (value && value !== 'default') search.set(key, value)
    })
    setParams(search)
  }

  function go(page: number) {
    const search = new URLSearchParams(params)
    if (page > 1) search.set('page', String(page))
    else search.delete('page')
    setParams(search)
    document.getElementById('recipes-heading')?.focus()
  }

  return <>
    <section className="discover" aria-labelledby="discover-title">
      <div className="discover__heading">
        <div>
          <h1 id="discover-title">Що сьогодні готуємо?</h1>
          <p>Знаходь рецепти й збирай меню на свій тиждень.</p>
        </div>
        <ActionLink to="/planner">Спланувати тиждень</ActionLink>
      </div>
      <div className="discover__picks" aria-label="Ідеї для меню">
        {[[6, 'Легкий обід', 'Quinoa Salad'], [11, 'Ситна вечеря', 'Chicken Biryani'], [3, 'До чаю', 'Chocolate Chip Cookies']].map(([id, label, name]) =>
          <Link className="pick" key={id} to={'/recipes/' + id}>
            <Photo src={import.meta.env.BASE_URL + 'food/' + id + '.webp'} eager />
            <span className="pick__copy"><span className="eyebrow">{label}</span><strong>{name}</strong></span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>,
        )}
      </div>
    </section>

    <section className="recipes" aria-labelledby="recipes-heading">
      <div className="section-heading">
        <h2 id="recipes-heading" tabIndex={-1}>Рецепти</h2>
        <p role="status">{items.length} у каталозі за цими умовами</p>
      </div>
      <div className="chips" role="group" aria-label="Тип прийому їжі">
        {meals.map(([value, label]) => <button key={value} type="button" aria-pressed={meal === value}
          onClick={() => apply({ ...filters, meal: value })}>{label}</button>)}
        {meal && !meals.some(([value]) => value === meal) && <button aria-pressed="true" onClick={() => apply({ ...filters, meal: '' })}>{meal} ×</button>}
      </div>
      <CatalogForm key={JSON.stringify(filters)} filters={filters} tags={[...(tags.data ?? [])].sort()}
        apply={(next) => { apply(next); document.getElementById('recipes-heading')?.focus() }} />
      {(catalog.isFetching || tags.isFetching) && <p className="catalog-status" role="status">Оновлюємо каталог…</p>}
      {(catalog.isError || tags.isError) && <Notice error title="Не вдалося оновити каталог. Показуємо збережену копію.">
        <button className="button button--text" onClick={() => {
          if (catalog.isError) void catalog.refetch()
          if (tags.isError) void tags.refetch()
        }}>Повторити</button>
      </Notice>}
      {catalog.isPaused && tags.isPaused && <p className="catalog-status" role="status">Оновлення каталогу продовжиться після підключення.</p>}
      {items.length ? <div className="recipe-grid">
        {items.slice((page - 1) * size, page * size).map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
      </div> : <Notice title="Рецептів за цими умовами немає.">
        <button className="button button--text" onClick={() => setParams({})}>Скинути фільтри</button>
      </Notice>}
      {pages > 1 && <nav className="pagination" aria-label="Сторінки каталогу">
        <button className="icon-button" aria-label="Попередня сторінка" disabled={page <= 1} onClick={() => go(page - 1)}><ArrowLeft size={19} /></button>
        <span role="status">Сторінка {page} з {pages}</span>
        <button className="icon-button" aria-label="Наступна сторінка" disabled={page >= pages} onClick={() => go(page + 1)}><ArrowRight size={19} /></button>
      </nav>}
    </section>
  </>
}

export function Favorites() {
  const favorites = usePreferences((state) => state.favorites)
  const catalog = useQuery(recipesQuery)
  const items = (catalog.data ?? []).filter((recipe) => favorites.includes(recipe.id))
  return <section>
    <div className="page-heading"><h1>Обране</h1><p>Рецепти, до яких хочеться повернутися.</p></div>
    {items.length ? <div className="recipe-grid">{items.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}</div>
      : <Notice title="Тут поки порожньо."><ActionLink to="/">Переглянути рецепти</ActionLink></Notice>}
  </section>
}

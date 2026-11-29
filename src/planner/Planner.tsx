import { useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { ActionLink, Notice } from '../shared/ui'
import { addDays, dateKey, dayFormat, monday, weekdayFormat } from './dates'
import { MealDialog } from './MealDialog'
import { mealKey, slotLabel, slots, usePlan, usePreferences, type Meal } from './store'

export function Planner() {
  const { role, setRole } = usePreferences()
  const items = usePlan((state) => state.items)
  const [offset, setOffset] = useState(0)
  const [editing, setEditing] = useState<Meal | null>(null)
  const [message, setMessage] = useState('')
  const start = monday(offset)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const total = days.reduce((sum, day) => sum + slots.reduce((calories, slot) => {
    const meal = items[mealKey(dateKey(day), slot)]
    return calories + (meal ? meal.calories * meal.portions : 0)
  }, 0), 0)
  const number = new Intl.NumberFormat('uk-UA')

  return <section>
    <div className="page-heading">
      <h1 tabIndex={-1}>Мій тиждень</h1>
      <p>Розклади улюблені страви по днях і переглядай калорійність запланованих порцій.</p>
    </div>
    {role === 'guest' ? <Notice title="Гість може переглядати каталог.">
      <p>Увімкни режим планувальника, щоб зберігати рецепти й наповнювати меню.</p>
      <button className="button button--primary" onClick={() => {
        setRole('planner')
        document.querySelector<HTMLElement>('#main h1')?.focus()
      }}>Увімкнути планувальник</button>
    </Notice> : <>
      <div className="week-bar">
        <div className="week-bar__date" role="status">
          <CalendarDays size={20} aria-hidden="true" />
          <strong>{dayFormat.format(start)} — {dayFormat.format(days[6])}</strong>
        </div>
        <div className="week-bar__controls" role="group" aria-label="Змінити тиждень">
          <button className="icon-button" aria-label="Попередній тиждень" onClick={() => setOffset(offset - 1)}><ArrowLeft size={18} /></button>
          <button className="button button--text" onClick={() => setOffset(0)}>Цей тиждень</button>
          <button className="icon-button" aria-label="Наступний тиждень" onClick={() => setOffset(offset + 1)}><ArrowRight size={18} /></button>
        </div>
      </div>
      <div className="week-summary">
        <span>{number.format(total)} ккал у меню за тиждень</span>
        <ActionLink to="/">Додати рецепт</ActionLink>
      </div>
      <div role="status">{message && <p className="success">{message}</p>}</div>
      <div className="week-grid">
        {days.map((day) => {
          const date = dateKey(day)
          const dayTotal = slots.reduce((sum, slot) => {
            const item = items[mealKey(date, slot)]
            return sum + (item ? item.calories * item.portions : 0)
          }, 0)
          return <section className="day" key={date} aria-labelledby={'day-' + date}>
            <div className="day__heading">
              <h2 id={'day-' + date}>{weekdayFormat.format(day)}, {dayFormat.format(day)}</h2>
              <span>{number.format(dayTotal)} ккал</span>
            </div>
            <div className="day__slots">
              {slots.map((slot) => {
                const item = items[mealKey(date, slot)]
                return <div className="day__slot" key={slot}>
                  <span className="eyebrow">{slotLabel[slot]}</span>
                  {item ? <>
                    <Link to={'/recipes/' + item.recipeId}>{item.name}</Link>
                    <span>{item.portions} порц. · {item.calories * item.portions} ккал</span>
                    <button className="button button--text" aria-label={'Змінити: ' + item.name + ', ' + date + ', ' + slotLabel[slot]} onClick={() => { setMessage(''); setEditing(item) }}>Змінити</button>
                  </> : <span className="day__empty"><Plus aria-hidden="true" size={15} /> Не заплановано</span>}
                </div>
              })}
            </div>
          </section>
        })}
      </div>
      {editing && <MealDialog meal={editing} edit close={() => setEditing(null)} saved={setMessage} />}
    </>}
  </section>
}

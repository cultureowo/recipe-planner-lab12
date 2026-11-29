import { useId } from 'react'
import { useMutation } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { DayFields } from './MealFields'
import { dateKey } from './dates'
import { mealKey, mealSchema, usePlan, type Meal, type MealFields } from './store'
import { Dialog } from '../shared/ui'

export function MealDialog({ meal, edit = false, close, saved }: {
  meal: Pick<Meal, 'recipeId' | 'name' | 'calories'> & Partial<MealFields>
  edit?: boolean
  close: () => void
  saved: (message: string) => void
}) {
  const prefix = useId()
  const form = useForm<MealFields>({
    resolver: zodResolver(mealSchema),
    defaultValues: { date: meal.date ?? dateKey(new Date()), slot: meal.slot ?? 'dinner', portions: meal.portions ?? 1 },
  })
  const previousKey = edit && meal.date && meal.slot ? mealKey(meal.date, meal.slot) : undefined
  const mutation = useMutation({
    networkMode: 'always',
    mutationFn: async (fields: MealFields | null) => {
      const { change } = usePlan.getState()
      if (fields) change({ save: { ...meal, ...fields }, previousKey })
      else if (previousKey) change({ remove: previousKey })
    },
    onSuccess: (_data, fields) => {
      saved(fields ? (edit ? 'План оновлено.' : 'Страву додано до плану.') : 'Страву вилучено з плану.')
      close()
    },
  })
  return <Dialog title={edit ? 'Змінити прийом їжі' : 'Додати в меню'} close={close} busy={mutation.isPending}>
    <p className="dialog__recipe">{meal.name}</p>
    <form className="meal-form" noValidate aria-busy={mutation.isPending}
      onSubmit={form.handleSubmit((fields) => mutation.mutate(fields))}>
      <DayFields prefix={prefix} form={form} />
      {mutation.isError && <p role="alert" className="meal-form__error">{mutation.error.message}</p>}
      <div className="meal-form__actions">
        <button className="button button--primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Зберігаємо…' : mutation.isError ? 'Повторити збереження' : 'Зберегти'}
        </button>
        {edit && <button type="button" className="button button--text" disabled={mutation.isPending}
          onClick={() => mutation.mutate(null)}>{mutation.isPending && mutation.variables === null ? 'Вилучаємо…' : 'Вилучити'}</button>}
      </div>
    </form>
  </Dialog>
}

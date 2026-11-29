import type { UseFormReturn } from 'react-hook-form'
import { slotLabel, slots, type MealFields } from './store'

export function DayFields({ prefix, form }: { prefix: string; form: UseFormReturn<MealFields> }) {
  const { register, formState: { errors } } = form
  return <>
    <label htmlFor={prefix + '-date'}>Дата</label>
    <input id={prefix + '-date'} type="date" {...register('date')} aria-invalid={Boolean(errors.date)}
      aria-describedby={errors.date ? prefix + '-date-error' : undefined} />
    {errors.date && <span id={prefix + '-date-error'} className="meal-form__error">{errors.date.message}</span>}
    <label htmlFor={prefix + '-slot'}>Прийом їжі</label>
    <select id={prefix + '-slot'} {...register('slot')} aria-invalid={Boolean(errors.slot)}
      aria-describedby={errors.slot ? prefix + '-slot-error' : undefined}>
      {slots.map((slot) => <option key={slot} value={slot}>{slotLabel[slot]}</option>)}
    </select>
    {errors.slot && <span id={prefix + '-slot-error'} className="meal-form__error">{errors.slot.message}</span>}
    <label htmlFor={prefix + '-portions'}>Порції</label>
    <input id={prefix + '-portions'} type="number" min="1" max="12" {...register('portions', { valueAsNumber: true })}
      aria-invalid={Boolean(errors.portions)} aria-describedby={errors.portions ? prefix + '-portions-error' : undefined} />
    {errors.portions && <span id={prefix + '-portions-error'} className="meal-form__error">{errors.portions.message}</span>}
  </>
}

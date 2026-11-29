import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { z } from 'zod'

export const slots = ['breakfast', 'lunch', 'dinner'] as const
export const slotLabel = { breakfast: 'Сніданок', lunch: 'Обід', dinner: 'Вечеря' }

export const mealSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Оберіть день.').refine((date) => {
    const parsed = new Date(date + 'T00:00:00Z')
    return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === date
  }, 'Оберіть коректну дату.'),
  slot: z.enum(slots),
  portions: z.number().int().min(1, 'Щонайменше 1 порція.').max(12, 'Не більше 12 порцій.'),
})

export type MealFields = z.infer<typeof mealSchema>
const entrySchema = mealSchema.extend({
  recipeId: z.number().int().positive(),
  name: z.string(),
  calories: z.number().nonnegative(),
})
export type Meal = z.infer<typeof entrySchema>

type Role = 'guest' | 'planner'
type Preferences = {
  role: Role
  theme: 'light' | 'dark'
  favorites: number[]
  setRole: (role: Role) => void
  toggleTheme: () => void
  toggleFavorite: (id: number) => void
}

export const usePreferences = create<Preferences>()(persist((set, get) => ({
  role: 'guest',
  theme: typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  favorites: [],
  setRole: (role) => set({ role }),
  toggleTheme: () => set(({ theme }) => ({ theme: theme === 'light' ? 'dark' : 'light' })),
  toggleFavorite: (id) => {
    if (get().role !== 'planner') return
    set(({ favorites }) => ({
      favorites: favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id],
    }))
  },
}), {
  name: 'tarilka:preferences',
  partialize: ({ role, theme, favorites }) => ({ role, theme, favorites }),
}))

const planKey = 'tarilka:plan'
const planSchema = z.record(z.string(), entrySchema)

function readPlan(): Record<string, Meal> {
  const data = planSchema.safeParse(JSON.parse(localStorage.getItem(planKey) ?? '{}'))
  return data.success ? data.data : {}
}

type Plan = {
  items: Record<string, Meal>
  change: (operation: { save: Meal; previousKey?: string } | { remove: string }) => void
}

export function mealKey(date: string, slot: Meal['slot']) {
  return date + ':' + slot
}

export const usePlan = create<Plan>((set) => {
  let items: Plan['items'] = {}
  try {
    items = readPlan()
  } catch {
    // The catalog is available even when browser storage is unavailable.
  }
  return {
    items,
    change(operation) {
      if (usePreferences.getState().role !== 'planner') throw new Error('Увімкніть режим планувальника.')
      const next = readPlan()
      if ('save' in operation) {
        const meal = entrySchema.parse(operation.save)
        const key = mealKey(meal.date, meal.slot)
        if (next[key] && key !== operation.previousKey) {
          throw new Error('Цей прийом їжі вже заплановано. Оберіть інший день або прийом.')
        }
        if (operation.previousKey) delete next[operation.previousKey]
        next[key] = meal
      } else {
        delete next[operation.remove]
      }
      localStorage.setItem(planKey, JSON.stringify(next))
      set({ items: next })
    },
  }
})

window.addEventListener('storage', (event) => {
  if (event.key !== planKey && event.key !== null) return
  try {
    usePlan.setState({ items: readPlan() })
  } catch {
    // A malformed value in another tab must not erase the displayed plan.
  }
})

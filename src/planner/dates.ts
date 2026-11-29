export function dateKey(date: Date) {
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  return parts.map((value) => String(value).padStart(2, '0')).join('-')
}

export function addDays(date: Date, days: number) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function monday(offset: number) {
  const today = new Date()
  return addDays(today, -((today.getDay() + 6) % 7) + offset * 7)
}

export const dayFormat = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' })
export const weekdayFormat = new Intl.DateTimeFormat('uk-UA', { weekday: 'long' })

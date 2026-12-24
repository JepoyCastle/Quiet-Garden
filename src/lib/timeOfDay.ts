export const TIMES_OF_DAY = ['morning', 'afternoon', 'golden', 'night'] as const
export type TimeOfDay = (typeof TIMES_OF_DAY)[number]

export const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  golden: 'Golden hour',
  night: 'Night',
}

/** Which light the garden is in, by the visitor's own clock. */
export function timeOfDayAt(date: Date): TimeOfDay {
  const hour = date.getHours()
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 20) return 'golden'
  return 'night'
}

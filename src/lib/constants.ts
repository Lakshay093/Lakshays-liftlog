// Muscle group definitions
export const MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Core',
  'Cardio',
  'Full Body',
] as const

export type MuscleGroup = typeof MUSCLE_GROUPS[number]

export const EQUIPMENT_TYPES = [
  'Barbell',
  'Dumbbells',
  'Cable Machine',
  'Machine',
  'Bodyweight',
  'Resistance Band',
  'Kettlebell',
  'Bar',
  'Ab Wheel',
  'Treadmill',
  'Bike',
  'Jump Rope',
  'Other',
] as const

export const MOOD_OPTIONS = [
  { value: 'great', label: '🔥 Great', color: '#22c55e' },
  { value: 'good', label: '💪 Good', color: '#84cc16' },
  { value: 'okay', label: '😐 Okay', color: '#eab308' },
  { value: 'tired', label: '😴 Tired', color: '#f97316' },
  { value: 'bad', label: '😣 Bad', color: '#ef4444' },
] as const

export const DIET_MODES = [
  { value: 'bulking', label: '📈 Bulking', multiplier: 1.2 },
  { value: 'maintenance', label: '⚖️ Maintenance', multiplier: 1.0 },
  { value: 'cutting', label: '📉 Cutting', multiplier: 0.8 },
] as const

// Mifflin-St Jeor formula helper
export function estimateTDEE(
  weight: number, // kg
  height: number, // cm
  age: number,
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active' = 'moderate'
) {
  const bmr = 10 * weight + 6.25 * height - 5 * age + 5
  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  }
  return Math.round(bmr * multipliers[activityLevel])
}

// Epley one-rep max formula
export function estimateOneRepMax(weight: number, reps: number): number {
  if (reps === 1) return weight
  return Math.round(weight * (1 + reps / 30))
}

// Volume calculation
export function calcVolume(weight: number, reps: number, sets: number): number {
  return Math.round(weight * reps * sets * 10) / 10
}

export const MOTIVATIONAL_QUOTES = [
  "The only bad workout is the one that didn't happen.",
  "Push yourself because no one else is going to do it for you.",
  "Great things never come from comfort zones.",
  "Success is what comes after you stop making excuses.",
  "It never gets easier, you just get stronger.",
  "Train insane or remain the same.",
  "Your body can stand almost anything. It's your mind you have to convince.",
  "The pain you feel today will be the strength you feel tomorrow.",
  "Strive for progress, not perfection.",
  "Sweat now, shine later.",
  "No pain, no gain. Shut up and train.",
  "Be stronger than your excuses.",
  "Champions train, losers complain.",
  "Discipline is doing what you hate to do but doing it like you love it.",
  "Every rep, every set, every day — it all adds up.",
]

export const MUSCLE_GROUP_COLORS: Record<string, string> = {
  Chest: '#ef4444',
  Back: '#3b82f6',
  Shoulders: '#8b5cf6',
  Biceps: '#f97316',
  Triceps: '#ec4899',
  Legs: '#22c55e',
  Core: '#eab308',
  Cardio: '#06b6d4',
  'Full Body': '#a78bfa',
}

export const MUSCLE_GROUP_ICONS: Record<string, string> = {
  Chest: '💪',
  Back: '🔙',
  Shoulders: '🏋️',
  Biceps: '💪',
  Triceps: '💪',
  Legs: '🦵',
  Core: '⚡',
  Cardio: '🏃',
  'Full Body': '🌟',
}

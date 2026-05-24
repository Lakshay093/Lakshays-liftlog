import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { subDays, format, getDay } from 'date-fns'

const MUSCLE_RECOVERY_DAYS: Record<string, number> = {
  Chest: 2,
  Back: 2,
  Shoulders: 2,
  Biceps: 1,
  Triceps: 1,
  Legs: 3,
  Core: 1,
  Cardio: 0,
  'Full Body': 2,
}

export async function GET() {
  try {
    const now = new Date()
    const last14 = subDays(now, 14)

    // Recent workouts with muscle groups
    const recentWorkouts = await prisma.workoutDay.findMany({
      where: {
        date: { gte: last14, lte: now },
        isRestDay: false,
      },
      include: {
        workoutExercises: {
          include: {
            exercise: { select: { muscleGroup: true } },
            sets: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    })

    // Find last trained date per muscle group
    const lastTrained: Record<string, Date> = {}
    for (const workout of recentWorkouts) {
      for (const we of workout.workoutExercises) {
        const mg = we.exercise.muscleGroup
        if (!lastTrained[mg] || new Date(workout.date) > lastTrained[mg]) {
          lastTrained[mg] = new Date(workout.date)
        }
      }
    }

    // Generate suggestions
    const suggestions: Array<{
      type: string
      priority: 'high' | 'medium' | 'low'
      message: string
      icon: string
    }> = []

    // Check recovery status for each muscle group
    const allMuscleGroups = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core']
    const recoveredMuscles: string[] = []
    const restingMuscles: string[] = []

    for (const mg of allMuscleGroups) {
      const last = lastTrained[mg]
      if (!last) {
        recoveredMuscles.push(mg)
      } else {
        const daysSince = Math.floor((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24))
        const recoveryDays = MUSCLE_RECOVERY_DAYS[mg] || 2
        if (daysSince >= recoveryDays) {
          recoveredMuscles.push(mg)
        } else {
          restingMuscles.push(mg)
        }
      }
    }

    if (recoveredMuscles.length > 0) {
      suggestions.push({
        type: 'muscle',
        priority: 'high',
        message: `Ready to train: ${recoveredMuscles.slice(0, 3).join(', ')}. These muscles are fully recovered.`,
        icon: '💪',
      })
    }

    // Calorie suggestions
    const last7Days = await prisma.workoutDay.findMany({
      where: { date: { gte: subDays(now, 7), lte: now }, totalCalories: { not: null } },
      select: { totalCalories: true, protein: true },
    })

    if (last7Days.length > 0) {
      const avgCals = last7Days.reduce((s, d) => s + (d.totalCalories || 0), 0) / last7Days.length
      const avgProtein = last7Days.reduce((s, d) => s + (d.protein || 0), 0) / last7Days.length

      if (avgCals < 1800) {
        suggestions.push({
          type: 'diet',
          priority: 'high',
          message: `Your average calorie intake (${Math.round(avgCals)} kcal) is low. Consider increasing to support muscle growth.`,
          icon: '🍽️',
        })
      } else if (avgCals > 3500) {
        suggestions.push({
          type: 'diet',
          priority: 'medium',
          message: `High calorie intake detected (${Math.round(avgCals)} kcal avg). Make sure it aligns with your goal.`,
          icon: '📊',
        })
      }

      if (avgProtein < 120) {
        suggestions.push({
          type: 'diet',
          priority: 'high',
          message: `Protein intake (${Math.round(avgProtein)}g avg) looks low. Aim for 1.6-2.2g per kg of body weight.`,
          icon: '🥩',
        })
      }
    }

    // Workout frequency suggestions
    const weekWorkouts = recentWorkouts.filter((w) => {
      const daysSince = Math.floor((now.getTime() - new Date(w.date).getTime()) / (1000 * 60 * 60 * 24))
      return daysSince <= 7
    })

    if (weekWorkouts.length < 3) {
      suggestions.push({
        type: 'consistency',
        priority: 'medium',
        message: `You've worked out ${weekWorkouts.length} times this week. Aim for 4-5 sessions for optimal progress.`,
        icon: '📅',
      })
    } else if (weekWorkouts.length >= 6) {
      suggestions.push({
        type: 'recovery',
        priority: 'medium',
        message: `You've trained 6+ days this week. Consider a rest day — muscles grow during recovery!`,
        icon: '😴',
      })
    }

    // Progressive overload tip
    const recentPR = await prisma.progressRecord.findFirst({
      where: { date: { gte: subDays(now, 7) }, isPersonalRecord: true },
      include: { exercise: { select: { name: true } } },
      orderBy: { date: 'desc' },
    })

    if (recentPR) {
      suggestions.push({
        type: 'pr',
        priority: 'high',
        message: `New PR on ${recentPR.exercise.name}! 🎉 Keep pushing — progressive overload is working!`,
        icon: '🏆',
      })
    }

    // Day-of-week suggestion
    const todayDow = getDay(now) // 0=Sun, 1=Mon...
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    if (todayDow === 0 || todayDow === 6) {
      suggestions.push({
        type: 'schedule',
        priority: 'low',
        message: `It's ${dayNames[todayDow]}! A great day for active recovery — light stretching or cardio can help.`,
        icon: '🧘',
      })
    }

    // Generic overload tip
    suggestions.push({
      type: 'tip',
      priority: 'low',
      message: 'Progressive overload tip: If you hit all reps with good form last session, add 2.5kg next time.',
      icon: '📈',
    })

    return NextResponse.json({ data: suggestions })
  } catch (error) {
    console.error('GET /api/suggestions error:', error)
    return NextResponse.json({ error: 'Failed to load suggestions' }, { status: 500 })
  }
}

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { subDays, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, format } from 'date-fns'
import { estimateOneRepMax } from '@/lib/constants'

export async function GET() {
  try {
    const now = new Date()
    const todayStart = startOfDay(now)
    const todayEnd = endOfDay(now)
    const weekStart = startOfWeek(now, { weekStartsOn: 1 })
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 })
    const monthStart = startOfMonth(now)
    const monthEnd = endOfMonth(now)
    const last30 = subDays(now, 30)
    const last7 = subDays(now, 7)

    // Today's workout
    const todayWorkout = await prisma.workoutDay.findFirst({
      where: { date: { gte: todayStart, lte: todayEnd } },
      include: {
        workoutExercises: {
          include: { exercise: true, sets: true },
        },
      },
    })

    // This week's workouts (non-rest days)
    const weekWorkouts = await prisma.workoutDay.findMany({
      where: {
        date: { gte: weekStart, lte: weekEnd },
        isRestDay: false,
        workoutExercises: { some: {} },
      },
    })

    // This month workouts
    const monthWorkouts = await prisma.workoutDay.findMany({
      where: {
        date: { gte: monthStart, lte: monthEnd },
        isRestDay: false,
        workoutExercises: { some: {} },
      },
    })

    // Last 30 days for streak
    const last30Workouts = await prisma.workoutDay.findMany({
      where: {
        date: { gte: last30, lte: now },
        isRestDay: false,
        workoutExercises: { some: {} },
      },
      orderBy: { date: 'desc' },
    })

    // Calculate streak
    let streak = 0
    let checkDate = new Date(now)
    const workoutDates = new Set(
      last30Workouts.map((w) => format(new Date(w.date), 'yyyy-MM-dd'))
    )
    while (true) {
      const dateStr = format(checkDate, 'yyyy-MM-dd')
      if (workoutDates.has(dateStr)) {
        streak++
        checkDate = subDays(checkDate, 1)
      } else if (streak === 0) {
        // Check yesterday if today not logged
        checkDate = subDays(checkDate, 1)
        const yStr = format(checkDate, 'yyyy-MM-dd')
        if (workoutDates.has(yStr)) {
          streak++
          checkDate = subDays(checkDate, 1)
        } else {
          break
        }
      } else {
        break
      }
    }

    // Total volume today
    let todayVolume = 0
    if (todayWorkout) {
      todayWorkout.workoutExercises.forEach((we) => {
        we.sets.forEach((s) => {
          todayVolume += s.weight * s.reps
        })
      })
    }

    // Last 7 days calorie trend
    const last7Workouts = await prisma.workoutDay.findMany({
      where: { date: { gte: last7, lte: now } },
      orderBy: { date: 'asc' },
    })

    // Total exercises all time
    const totalExercises = await prisma.workoutExercise.count()
    const totalSets = await prisma.workoutSet.count()

    // All time volume
    const allSets = await prisma.workoutSet.findMany()
    const allTimeVolume = allSets.reduce((sum, s) => sum + s.weight * s.reps, 0)

    // Personal records (most recent PRs)
    const prs = await prisma.progressRecord.findMany({
      where: { isPersonalRecord: true },
      include: { exercise: { select: { name: true, muscleGroup: true } } },
      orderBy: { date: 'desc' },
      take: 5,
    })

    // Monthly consistency score
    const daysInMonth = monthEnd.getDate()
    const consistencyScore = Math.round((monthWorkouts.length / daysInMonth) * 100)

    // Body weight history
    const bodyWeightHistory = await prisma.workoutDay.findMany({
      where: { bodyWeight: { not: null }, date: { gte: last30 } },
      select: { date: true, bodyWeight: true },
      orderBy: { date: 'asc' },
    })

    return NextResponse.json({
      data: {
        todayWorkout,
        todayVolume: Math.round(todayVolume),
        weekWorkoutCount: weekWorkouts.length,
        monthWorkoutCount: monthWorkouts.length,
        streak,
        totalExercises,
        totalSets,
        allTimeVolume: Math.round(allTimeVolume),
        consistencyScore,
        caloriesTrend: last7Workouts.map((w) => ({
          date: format(new Date(w.date), 'MMM d'),
          calories: w.totalCalories || 0,
          protein: w.protein || 0,
        })),
        bodyWeightHistory: bodyWeightHistory.map((w) => ({
          date: format(new Date(w.date), 'MMM d'),
          weight: w.bodyWeight,
        })),
        personalRecords: prs,
      },
    })
  } catch (error) {
    console.error('GET /api/dashboard error:', error)
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 })
  }
}

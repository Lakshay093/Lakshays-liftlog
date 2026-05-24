import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { startOfDay, endOfDay } from 'date-fns'

// GET /api/workout-days - list all or by date
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')
    const month = searchParams.get('month') // YYYY-MM
    const limit = parseInt(searchParams.get('limit') || '30')

    if (date) {
      const d = new Date(date)
      const workout = await prisma.workoutDay.findFirst({
        where: {
          date: {
            gte: startOfDay(d),
            lte: endOfDay(d),
          },
        },
        include: {
          workoutExercises: {
            orderBy: { order: 'asc' },
            include: {
              exercise: true,
              sets: { orderBy: { setNumber: 'asc' } },
            },
          },
        },
      })
      return NextResponse.json({ data: workout })
    }

    if (month) {
      const [year, m] = month.split('-').map(Number)
      const start = new Date(year, m - 1, 1)
      const end = new Date(year, m, 0, 23, 59, 59)
      const workouts = await prisma.workoutDay.findMany({
        where: { date: { gte: start, lte: end } },
        orderBy: { date: 'desc' },
        include: {
          workoutExercises: {
            include: { sets: true, exercise: { select: { name: true, muscleGroup: true } } },
          },
        },
      })
      return NextResponse.json({ data: workouts })
    }

    const workouts = await prisma.workoutDay.findMany({
      orderBy: { date: 'desc' },
      take: limit,
      include: {
        workoutExercises: {
          include: { sets: true, exercise: { select: { name: true, muscleGroup: true } } },
        },
      },
    })
    return NextResponse.json({ data: workouts })
  } catch (error) {
    console.error('GET /api/workout-days error:', error)
    return NextResponse.json({ error: 'Failed to fetch workouts' }, { status: 500 })
  }
}

// POST /api/workout-days - create a workout day
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      date,
      totalCalories,
      protein,
      carbs,
      fats,
      waterIntake,
      bodyWeight,
      workoutDuration,
      mood,
      energyLevel,
      isRestDay,
      notes,
      dietNotes,
    } = body

    if (!date) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 })
    }

    const d = new Date(date)

    // Check if already exists
    const existing = await prisma.workoutDay.findFirst({
      where: {
        date: { gte: startOfDay(d), lte: endOfDay(d) },
      },
    })

    if (existing) {
      // Update instead
      const updated = await prisma.workoutDay.update({
        where: { id: existing.id },
        data: {
          totalCalories: totalCalories ?? undefined,
          protein: protein ?? undefined,
          carbs: carbs ?? undefined,
          fats: fats ?? undefined,
          waterIntake: waterIntake ?? undefined,
          bodyWeight: bodyWeight ?? undefined,
          workoutDuration: workoutDuration ?? undefined,
          mood: mood ?? undefined,
          energyLevel: energyLevel ?? undefined,
          isRestDay: isRestDay ?? false,
          notes: notes ?? undefined,
          dietNotes: dietNotes ?? undefined,
        },
        include: {
          workoutExercises: {
            include: { exercise: true, sets: true },
          },
        },
      })
      return NextResponse.json({ data: updated })
    }

    const workout = await prisma.workoutDay.create({
      data: {
        date: d,
        totalCalories,
        protein,
        carbs,
        fats,
        waterIntake,
        bodyWeight,
        workoutDuration,
        mood,
        energyLevel,
        isRestDay: isRestDay ?? false,
        notes,
        dietNotes,
      },
      include: {
        workoutExercises: {
          include: { exercise: true, sets: true },
        },
      },
    })

    return NextResponse.json({ data: workout }, { status: 201 })
  } catch (error) {
    console.error('POST /api/workout-days error:', error)
    return NextResponse.json({ error: 'Failed to create workout' }, { status: 500 })
  }
}

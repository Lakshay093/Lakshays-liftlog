import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { estimateOneRepMax } from '@/lib/constants'

// POST /api/workout-exercises - add exercise to a workout day
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { workoutDayId, exerciseId, notes, sets } = body

    if (!workoutDayId || !exerciseId) {
      return NextResponse.json({ error: 'workoutDayId and exerciseId are required' }, { status: 400 })
    }

    // Count existing exercises for order
    const count = await prisma.workoutExercise.count({ where: { workoutDayId } })

    const workoutExercise = await prisma.workoutExercise.create({
      data: {
        workoutDayId,
        exerciseId,
        notes: notes || null,
        order: count,
        sets: sets
          ? {
              create: sets.map((s: { setNumber: number; weight: number; reps: number; restTime?: number; completed?: boolean }) => ({
                setNumber: s.setNumber,
                weight: s.weight || 0,
                reps: s.reps || 0,
                restTime: s.restTime || null,
                completed: s.completed ?? true,
              })),
            }
          : undefined,
      },
      include: {
        exercise: true,
        sets: { orderBy: { setNumber: 'asc' } },
      },
    })

    // Update progress record
    if (sets && sets.length > 0) {
      const totalVolume = sets.reduce((sum: number, s: { weight: number; reps: number }) => sum + s.weight * s.reps, 0)
      const maxWeight = Math.max(...sets.map((s: { weight: number }) => s.weight))
      const bestReps = Math.max(...sets.map((s: { reps: number }) => s.reps))
      const e1rm = estimateOneRepMax(maxWeight, bestReps)

      // Check if this is a PR
      const lastRecord = await prisma.progressRecord.findFirst({
        where: { exerciseId },
        orderBy: { date: 'desc' },
      })

      const isPR = !lastRecord || maxWeight > lastRecord.maxWeight || totalVolume > lastRecord.totalVolume

      await prisma.progressRecord.create({
        data: {
          exerciseId,
          date: new Date(),
          maxWeight,
          totalVolume,
          bestReps,
          estimatedOneRepMax: e1rm,
          isPersonalRecord: isPR,
        },
      })
    }

    return NextResponse.json({ data: workoutExercise }, { status: 201 })
  } catch (error) {
    console.error('POST /api/workout-exercises error:', error)
    return NextResponse.json({ error: 'Failed to add exercise to workout' }, { status: 500 })
  }
}

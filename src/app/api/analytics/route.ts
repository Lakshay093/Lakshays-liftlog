import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { subDays, format } from 'date-fns'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const exerciseId = searchParams.get('exerciseId')
    const days = parseInt(searchParams.get('days') || '90')

    const since = subDays(new Date(), days)

    if (exerciseId) {
      // Single exercise progress
      const records = await prisma.progressRecord.findMany({
        where: { exerciseId, date: { gte: since } },
        orderBy: { date: 'asc' },
        include: { exercise: { select: { name: true, muscleGroup: true } } },
      })

      const allRecords = await prisma.progressRecord.findMany({
        where: { exerciseId },
        orderBy: { totalVolume: 'desc' },
        take: 1,
      })

      const pr = allRecords[0]
      const lastTwo = await prisma.progressRecord.findMany({
        where: { exerciseId },
        orderBy: { date: 'desc' },
        take: 2,
      })

      let vsLastSession = null
      if (lastTwo.length >= 2) {
        const diff = lastTwo[0].totalVolume - lastTwo[1].totalVolume
        const pct = lastTwo[1].totalVolume > 0
          ? Math.round((diff / lastTwo[1].totalVolume) * 100)
          : 0
        vsLastSession = { diff: Math.round(diff), pct }
      }

      return NextResponse.json({
        data: {
          records: records.map((r) => ({
            date: format(new Date(r.date), 'MMM d'),
            weight: r.maxWeight,
            volume: Math.round(r.totalVolume),
            reps: r.bestReps,
            e1rm: r.estimatedOneRepMax,
            isPR: r.isPersonalRecord,
          })),
          pr: pr ? { maxWeight: pr.maxWeight, totalVolume: Math.round(pr.totalVolume), bestReps: pr.bestReps } : null,
          vsLastSession,
        },
      })
    }

    // All exercises overview
    const exercises = await prisma.exercise.findMany({
      where: {
        progressRecords: { some: { date: { gte: since } } },
      },
      include: {
        progressRecords: {
          where: { date: { gte: since } },
          orderBy: { date: 'asc' },
        },
      },
    })

    // Muscle group volume breakdown
    const muscleGroupVolume: Record<string, number> = {}
    for (const ex of exercises) {
      const vol = ex.progressRecords.reduce((sum, r) => sum + r.totalVolume, 0)
      muscleGroupVolume[ex.muscleGroup] = (muscleGroupVolume[ex.muscleGroup] || 0) + vol
    }

    // Volume over time (last 30 days)
    const volumeByDay = await prisma.workoutDay.findMany({
      where: { date: { gte: subDays(new Date(), 30) } },
      include: {
        workoutExercises: {
          include: { sets: true },
        },
      },
      orderBy: { date: 'asc' },
    })

    const volumeTrend = volumeByDay.map((day) => {
      const vol = day.workoutExercises.reduce((sum, we) =>
        sum + we.sets.reduce((s2, s) => s2 + s.weight * s.reps, 0), 0
      )
      return {
        date: format(new Date(day.date), 'MMM d'),
        volume: Math.round(vol),
      }
    })

    return NextResponse.json({
      data: {
        exercises: exercises.map((e) => ({
          id: e.id,
          name: e.name,
          muscleGroup: e.muscleGroup,
          sessionCount: e.progressRecords.length,
          lastVolume: e.progressRecords.length > 0
            ? Math.round(e.progressRecords[e.progressRecords.length - 1].totalVolume)
            : 0,
          maxWeight: e.progressRecords.length > 0
            ? Math.max(...e.progressRecords.map((r) => r.maxWeight))
            : 0,
        })),
        muscleGroupVolume: Object.entries(muscleGroupVolume).map(([name, value]) => ({
          name,
          value: Math.round(value),
        })),
        volumeTrend,
      },
    })
  } catch (error) {
    console.error('GET /api/analytics error:', error)
    return NextResponse.json({ error: 'Failed to load analytics' }, { status: 500 })
  }
}

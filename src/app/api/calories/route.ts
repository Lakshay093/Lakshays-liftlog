import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { subDays, format } from 'date-fns'

export async function GET() {
  try {
    const now = new Date()
    const last7 = subDays(now, 7)
    const last30 = subDays(now, 30)

    // Last 7 days calorie breakdown
    const recentDays = await prisma.workoutDay.findMany({
      where: { date: { gte: last7, lte: now } },
      orderBy: { date: 'asc' },
      select: {
        date: true,
        totalCalories: true,
        protein: true,
        carbs: true,
        fats: true,
        waterIntake: true,
        bodyWeight: true,
      },
    })

    // Averages over last 30 days
    const last30Days = await prisma.workoutDay.findMany({
      where: {
        date: { gte: last30, lte: now },
        totalCalories: { not: null },
      },
      select: {
        totalCalories: true,
        protein: true,
        carbs: true,
        fats: true,
        waterIntake: true,
      },
    })

    const avgCalories = last30Days.length > 0
      ? Math.round(last30Days.reduce((s, d) => s + (d.totalCalories || 0), 0) / last30Days.length)
      : 0
    const avgProtein = last30Days.length > 0
      ? Math.round(last30Days.reduce((s, d) => s + (d.protein || 0), 0) / last30Days.length)
      : 0
    const avgCarbs = last30Days.length > 0
      ? Math.round(last30Days.reduce((s, d) => s + (d.carbs || 0), 0) / last30Days.length)
      : 0
    const avgFats = last30Days.length > 0
      ? Math.round(last30Days.reduce((s, d) => s + (d.fats || 0), 0) / last30Days.length)
      : 0

    return NextResponse.json({
      data: {
        recentDays: recentDays.map((d) => ({
          date: format(new Date(d.date), 'EEE'),
          calories: d.totalCalories || 0,
          protein: d.protein || 0,
          carbs: d.carbs || 0,
          fats: d.fats || 0,
          water: d.waterIntake || 0,
          weight: d.bodyWeight,
        })),
        averages: { avgCalories, avgProtein, avgCarbs, avgFats },
        bodyWeightHistory: recentDays
          .filter((d) => d.bodyWeight)
          .map((d) => ({
            date: format(new Date(d.date), 'MMM d'),
            weight: d.bodyWeight,
          })),
      },
    })
  } catch (error) {
    console.error('GET /api/calories error:', error)
    return NextResponse.json({ error: 'Failed to load calorie data' }, { status: 500 })
  }
}

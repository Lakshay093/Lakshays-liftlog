import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const plans = await prisma.dietPlan.findMany({
      orderBy: { createdAt: 'desc' },
      take: 1,
    })
    const goals = await prisma.goal.findMany({ orderBy: { createdAt: 'desc' } })
    return NextResponse.json({ data: { plan: plans[0] || null, goals } })
  } catch {
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, ...data } = body

    if (type === 'dietPlan') {
      // Deactivate others
      await prisma.dietPlan.updateMany({ data: { isActive: false } })
      const plan = await prisma.dietPlan.create({ data: { ...data, isActive: true } })
      return NextResponse.json({ data: plan }, { status: 201 })
    }

    if (type === 'goal') {
      const goal = await prisma.goal.create({ data })
      return NextResponse.json({ data: goal }, { status: 201 })
    }

    return NextResponse.json({ error: 'Unknown type' }, { status: 400 })
  } catch {
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 })
  }
}

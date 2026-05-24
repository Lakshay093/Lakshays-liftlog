import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/workout-days/[id]
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const workout = await prisma.workoutDay.findUnique({
      where: { id },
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
    if (!workout) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ data: workout })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch workout' }, { status: 500 })
  }
}

// PATCH /api/workout-days/[id]
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const workout = await prisma.workoutDay.update({
      where: { id },
      data: body,
      include: {
        workoutExercises: {
          include: { exercise: true, sets: true },
        },
      },
    })
    return NextResponse.json({ data: workout })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update workout' }, { status: 500 })
  }
}

// DELETE /api/workout-days/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.workoutDay.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete workout' }, { status: 500 })
  }
}


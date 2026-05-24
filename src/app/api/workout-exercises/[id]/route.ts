import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { notes, sets } = body

    const updated = await prisma.workoutExercise.update({
      where: { id },
      data: {
        notes: notes ?? undefined,
      },
      include: {
        exercise: true,
        sets: { orderBy: { setNumber: 'asc' } },
      },
    })

    // Replace sets if provided
    if (sets) {
      await prisma.workoutSet.deleteMany({ where: { workoutExerciseId: id } })
      if (sets.length > 0) {
        await prisma.workoutSet.createMany({
          data: sets.map((s: { setNumber: number; weight: number; reps: number; restTime?: number; completed?: boolean }) => ({
            workoutExerciseId: id,
            setNumber: s.setNumber,
            weight: s.weight || 0,
            reps: s.reps || 0,
            restTime: s.restTime || null,
            completed: s.completed ?? true,
          })),
        })
      }
    }

    return NextResponse.json({ data: updated })
  } catch {
    return NextResponse.json({ error: 'Failed to update workout exercise' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.workoutExercise.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete workout exercise' }, { status: 500 })
  }
}


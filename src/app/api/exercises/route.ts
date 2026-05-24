import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/exercises
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const muscleGroup = searchParams.get('muscleGroup')
    const search = searchParams.get('search')

    const exercises = await prisma.exercise.findMany({
      where: {
        ...(muscleGroup && muscleGroup !== 'All' ? { muscleGroup } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { muscleGroup: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: [{ muscleGroup: 'asc' }, { name: 'asc' }],
    })

    return NextResponse.json({ data: exercises })
  } catch (error) {
    console.error('GET /api/exercises error:', error)
    return NextResponse.json({ error: 'Failed to fetch exercises' }, { status: 500 })
  }
}

// POST /api/exercises
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, muscleGroup, equipment, defaultSets, defaultReps, instructions } = body

    if (!name || !muscleGroup) {
      return NextResponse.json({ error: 'Name and muscle group are required' }, { status: 400 })
    }

    const exercise = await prisma.exercise.create({
      data: {
        name,
        muscleGroup,
        equipment: equipment || null,
        defaultSets: defaultSets || 3,
        defaultReps: defaultReps || 10,
        instructions: instructions || null,
        isCustom: true,
      },
    })

    return NextResponse.json({ data: exercise }, { status: 201 })
  } catch (error) {
    console.error('POST /api/exercises error:', error)
    return NextResponse.json({ error: 'Failed to create exercise' }, { status: 500 })
  }
}

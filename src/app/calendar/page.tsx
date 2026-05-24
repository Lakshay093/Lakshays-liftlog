'use client'

import { useEffect, useState } from 'react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, parseISO, getDay, addMonths, subMonths } from 'date-fns'
import { ChevronLeft, ChevronRight, Dumbbell, Flame, Droplets, Scale } from 'lucide-react'
import Link from 'next/link'
import { MUSCLE_GROUP_COLORS } from '@/lib/constants'

type WorkoutDay = {
  id: string
  date: string
  totalCalories: number | null
  protein: number | null
  carbs: number | null
  fats: number | null
  waterIntake: number | null
  bodyWeight: number | null
  workoutDuration: number | null
  mood: string | null
  isRestDay: boolean
  notes: string | null
  workoutExercises: {
    id: string
    exercise: { name: string; muscleGroup: string }
    sets: { weight: number; reps: number }[]
  }[]
}

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [monthData, setMonthData] = useState<WorkoutDay[]>([])
  const [selectedDay, setSelectedDay] = useState<WorkoutDay | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const month = format(currentMonth, 'yyyy-MM')
    setLoading(true)
    fetch(`/api/workout-days?month=${month}`)
      .then((r) => r.json())
      .then((j) => {
        setMonthData(j.data || [])
        setLoading(false)
      })
  }, [currentMonth])

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  })

  // Map date string -> workout
  const workoutMap: Record<string, WorkoutDay> = {}
  for (const w of monthData) {
    workoutMap[format(parseISO(w.date), 'yyyy-MM-dd')] = w
  }

  const firstDayOfWeek = getDay(startOfMonth(currentMonth))
  const blanks = Array.from({ length: firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1 })

  const getDayStatus = (dateStr: string) => {
    const w = workoutMap[dateStr]
    if (!w) return 'empty'
    if (w.isRestDay) return 'rest'
    if (w.workoutExercises?.length > 0) return 'workout'
    if (w.totalCalories) return 'calories'
    return 'logged'
  }

  const getMuscleSummary = (w: WorkoutDay) => {
    const groups = new Set(w.workoutExercises?.map((we) => we.exercise?.muscleGroup))
    return Array.from(groups).slice(0, 3)
  }

  return (
    <div className="page-container fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>Calendar</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>
            {monthData.filter((w) => !w.isRestDay && w.workoutExercises?.length > 0).length} workouts this month
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn-secondary" style={{ padding: '8px 12px' }} onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontWeight: 700, fontSize: 15, minWidth: 120, textAlign: 'center' }}>
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <button className="btn-secondary" style={{ padding: '8px 12px' }} onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedDay ? '1fr 360px' : '1fr', gap: 20 }}>
        {/* Calendar Grid */}
        <div className="glass-card" style={{ padding: 20 }}>
          {/* Day headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 8 }}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', padding: '6px 0' }}>
                {d}
              </div>
            ))}
          </div>

          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {[...Array(35)].map((_, i) => (
                <div key={i} className="shimmer" style={{ height: 70, borderRadius: 10 }} />
              ))}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {blanks.map((_, i) => <div key={`blank-${i}`} />)}

              {daysInMonth.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd')
                const w = workoutMap[dateStr]
                const status = getDayStatus(dateStr)
                const today = isToday(day)
                const isSelected = selectedDay && format(parseISO(selectedDay.date), 'yyyy-MM-dd') === dateStr

                const bgColor = status === 'workout'
                  ? 'rgba(124, 58, 237, 0.15)'
                  : status === 'rest'
                  ? 'rgba(34, 197, 94, 0.1)'
                  : status === 'calories'
                  ? 'rgba(234, 179, 8, 0.1)'
                  : 'var(--bg-elevated)'

                const borderColor = today
                  ? '#7c3aed'
                  : isSelected
                  ? '#a78bfa'
                  : status === 'workout'
                  ? 'rgba(124, 58, 237, 0.3)'
                  : status === 'rest'
                  ? 'rgba(34, 197, 94, 0.3)'
                  : 'var(--border)'

                const muscles = w ? getMuscleSummary(w) : []

                return (
                  <div
                    key={dateStr}
                    onClick={() => setSelectedDay(w || null)}
                    style={{
                      minHeight: 70,
                      padding: 8,
                      borderRadius: 10,
                      background: bgColor,
                      border: `1px solid ${borderColor}`,
                      cursor: w ? 'pointer' : 'default',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                    }}
                    onMouseEnter={(e) => {
                      if (w) (e.currentTarget as HTMLElement).style.borderColor = '#7c3aed'
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) (e.currentTarget as HTMLElement).style.borderColor = borderColor
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: today ? 800 : 500,
                          color: today ? '#a78bfa' : 'var(--text-primary)',
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: today ? 'rgba(124, 58, 237, 0.3)' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {format(day, 'd')}
                      </span>
                      {status === 'workout' && <Dumbbell size={10} color="#a78bfa" />}
                      {status === 'rest' && <span style={{ fontSize: 10 }}>😴</span>}
                    </div>

                    {muscles.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                        {muscles.map((mg) => (
                          <div
                            key={mg}
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 3,
                              background: MUSCLE_GROUP_COLORS[mg] || '#7c3aed',
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {w?.totalCalories && (
                      <p style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>
                        {Math.round(w.totalCalories / 100) / 10}k kcal
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Legend */}
          <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap' }}>
            {[
              { color: 'rgba(124, 58, 237, 0.15)', border: 'rgba(124, 58, 237, 0.3)', label: 'Workout' },
              { color: 'rgba(34, 197, 94, 0.1)', border: 'rgba(34, 197, 94, 0.3)', label: 'Rest Day' },
              { color: 'rgba(234, 179, 8, 0.1)', border: 'rgba(234, 179, 8, 0.3)', label: 'Diet Only' },
              { color: 'var(--bg-elevated)', border: 'var(--border)', label: 'No Log' },
            ].map((l) => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, borderRadius: 3, background: l.color, border: `1px solid ${l.border}` }} />
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{l.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Day Detail Panel */}
        {selectedDay && (
          <div className="glass-card" style={{ padding: 20, alignSelf: 'start' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>
                {format(parseISO(selectedDay.date), 'EEE, MMM d yyyy')}
              </h3>
              <Link href={`/workout?date=${format(parseISO(selectedDay.date), 'yyyy-MM-dd')}`}>
                <button className="btn-secondary" style={{ fontSize: 12, padding: '6px 12px' }}>Edit</button>
              </Link>
            </div>

            {selectedDay.isRestDay && (
              <div style={{ padding: '10px 14px', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 10, marginBottom: 12 }}>
                <p style={{ fontSize: 13, color: '#4ade80' }}>😴 Rest Day</p>
              </div>
            )}

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
              {selectedDay.workoutDuration && (
                <div style={{ padding: '10px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>Duration</p>
                  <p style={{ fontSize: 16, fontWeight: 700, color: '#7c3aed' }}>{selectedDay.workoutDuration}m</p>
                </div>
              )}
              {selectedDay.bodyWeight && (
                <div style={{ padding: '10px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>Body Weight</p>
                  <p style={{ fontSize: 16, fontWeight: 700, color: '#22c55e' }}>{selectedDay.bodyWeight}kg</p>
                </div>
              )}
              {selectedDay.totalCalories && (
                <div style={{ padding: '10px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>Calories</p>
                  <p style={{ fontSize: 16, fontWeight: 700, color: '#f97316' }}>{selectedDay.totalCalories}kcal</p>
                </div>
              )}
              {selectedDay.protein && (
                <div style={{ padding: '10px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>Protein</p>
                  <p style={{ fontSize: 16, fontWeight: 700, color: '#3b82f6' }}>{selectedDay.protein}g</p>
                </div>
              )}
            </div>

            {/* Exercises */}
            {selectedDay.workoutExercises?.length > 0 && (
              <div>
                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>
                  Exercises
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {selectedDay.workoutExercises.map((we) => {
                    const vol = we.sets.reduce((s, set) => s + set.weight * set.reps, 0)
                    return (
                      <div
                        key={we.id}
                        style={{
                          padding: '10px 12px',
                          background: 'var(--bg-elevated)',
                          borderRadius: 10,
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{we.exercise?.name}</span>
                          <span style={{ fontSize: 11, color: '#7c3aed', fontWeight: 600 }}>{Math.round(vol)}kg vol</span>
                        </div>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {we.sets.map((s, i) => (
                            <span
                              key={i}
                              style={{
                                fontSize: 10,
                                padding: '2px 6px',
                                background: 'var(--bg-card)',
                                borderRadius: 6,
                                color: 'var(--text-muted)',
                                border: '1px solid var(--border)',
                              }}
                            >
                              {s.weight}kg×{s.reps}
                            </span>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {selectedDay.notes && (
              <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Notes</p>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{selectedDay.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

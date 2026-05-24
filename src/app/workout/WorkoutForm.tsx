'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { format } from 'date-fns'
import {
  Plus,
  Trash2,
  Save,
  ChevronDown,
  ChevronUp,
  Search,
  X,
  Check,
  Loader2,
} from 'lucide-react'
import { MUSCLE_GROUPS, MOOD_OPTIONS, MUSCLE_GROUP_COLORS } from '@/lib/constants'

type SetRow = { setNumber: number; weight: number; reps: number; restTime: number; completed: boolean }
type ExerciseEntry = {
  id?: string
  exerciseId: string
  exerciseName: string
  muscleGroup: string
  notes: string
  sets: SetRow[]
  isExpanded: boolean
}

type LibraryExercise = {
  id: string
  name: string
  muscleGroup: string
  equipment: string | null
  defaultSets: number
  defaultReps: number
}

export default function WorkoutForm() {
  const searchParams = useSearchParams()
  const dateParam = searchParams.get('date')
  const [selectedDate, setSelectedDate] = useState(dateParam || format(new Date(), 'yyyy-MM-dd'))
  const [workoutDayId, setWorkoutDayId] = useState<string | null>(null)
  const [exercises, setExercises] = useState<ExerciseEntry[]>([])
  const [library, setLibrary] = useState<LibraryExercise[]>([])
  const [showPicker, setShowPicker] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterGroup, setFilterGroup] = useState('All')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  const [totalCalories, setTotalCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fats, setFats] = useState('')
  const [waterIntake, setWaterIntake] = useState('')
  const [bodyWeight, setBodyWeight] = useState('')
  const [workoutDuration, setWorkoutDuration] = useState('')
  const [mood, setMood] = useState('')
  const [energyLevel, setEnergyLevel] = useState('')
  const [isRestDay, setIsRestDay] = useState(false)
  const [dayNotes, setDayNotes] = useState('')
  const [dietNotes, setDietNotes] = useState('')

  const loadWorkout = useCallback(async (date: string) => {
    setLoading(true)
    const res = await fetch(`/api/workout-days?date=${date}`)
    const json = await res.json()
    const workout = json.data

    if (workout) {
      setWorkoutDayId(workout.id)
      setTotalCalories(workout.totalCalories?.toString() || '')
      setProtein(workout.protein?.toString() || '')
      setCarbs(workout.carbs?.toString() || '')
      setFats(workout.fats?.toString() || '')
      setWaterIntake(workout.waterIntake?.toString() || '')
      setBodyWeight(workout.bodyWeight?.toString() || '')
      setWorkoutDuration(workout.workoutDuration?.toString() || '')
      setMood(workout.mood || '')
      setEnergyLevel(workout.energyLevel?.toString() || '')
      setIsRestDay(workout.isRestDay || false)
      setDayNotes(workout.notes || '')
      setDietNotes(workout.dietNotes || '')
      setExercises(
        (workout.workoutExercises || []).map((we: any) => ({
          id: we.id,
          exerciseId: we.exerciseId,
          exerciseName: we.exercise?.name || '',
          muscleGroup: we.exercise?.muscleGroup || '',
          notes: we.notes || '',
          sets: (we.sets || []).map((s: any) => ({
            setNumber: s.setNumber,
            weight: s.weight,
            reps: s.reps,
            restTime: s.restTime || 60,
            completed: s.completed,
          })),
          isExpanded: true,
        }))
      )
    } else {
      setWorkoutDayId(null)
      setExercises([])
      setTotalCalories(''); setProtein(''); setCarbs(''); setFats('')
      setWaterIntake(''); setBodyWeight(''); setWorkoutDuration('')
      setMood(''); setEnergyLevel(''); setIsRestDay(false)
      setDayNotes(''); setDietNotes('')
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadWorkout(selectedDate) }, [selectedDate, loadWorkout])
  useEffect(() => {
    fetch('/api/exercises').then((r) => r.json()).then((j) => setLibrary(j.data || []))
  }, [])

  const filteredLibrary = library.filter((ex) => {
    const mg = filterGroup === 'All' || ex.muscleGroup === filterGroup
    const s = !searchTerm || ex.name.toLowerCase().includes(searchTerm.toLowerCase())
    return mg && s
  })

  const addExercise = (ex: LibraryExercise) => {
    const sets: SetRow[] = Array.from({ length: ex.defaultSets }, (_, i) => ({
      setNumber: i + 1, weight: 0, reps: ex.defaultReps, restTime: 60, completed: false,
    }))
    setExercises((p) => [...p, { exerciseId: ex.id, exerciseName: ex.name, muscleGroup: ex.muscleGroup, notes: '', sets, isExpanded: true }])
    setShowPicker(false)
  }

  const removeExercise = (idx: number) => setExercises((p) => p.filter((_, i) => i !== idx))

  const updateSet = (exIdx: number, setIdx: number, field: keyof SetRow, value: number | boolean) => {
    setExercises((p) => p.map((ex, i) => i !== exIdx ? ex : {
      ...ex, sets: ex.sets.map((s, j) => j === setIdx ? { ...s, [field]: value } : s)
    }))
  }

  const addSet = (exIdx: number) => {
    setExercises((p) => p.map((ex, i) => {
      if (i !== exIdx) return ex
      const last = ex.sets[ex.sets.length - 1]
      return { ...ex, sets: [...ex.sets, { setNumber: ex.sets.length + 1, weight: last?.weight || 0, reps: last?.reps || 10, restTime: last?.restTime || 60, completed: false }] }
    }))
  }

  const removeSet = (exIdx: number, setIdx: number) => {
    setExercises((p) => p.map((ex, i) => i !== exIdx ? ex : {
      ...ex, sets: ex.sets.filter((_, j) => j !== setIdx).map((s, j) => ({ ...s, setNumber: j + 1 }))
    }))
  }

  const toggleEx = (idx: number) => setExercises((p) => p.map((ex, i) => i === idx ? { ...ex, isExpanded: !ex.isExpanded } : ex))

  const saveWorkout = async () => {
    setSaving(true)
    try {
      const dayRes = await fetch('/api/workout-days', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate,
          totalCalories: totalCalories ? parseFloat(totalCalories) : null,
          protein: protein ? parseFloat(protein) : null,
          carbs: carbs ? parseFloat(carbs) : null,
          fats: fats ? parseFloat(fats) : null,
          waterIntake: waterIntake ? parseFloat(waterIntake) : null,
          bodyWeight: bodyWeight ? parseFloat(bodyWeight) : null,
          workoutDuration: workoutDuration ? parseInt(workoutDuration) : null,
          mood: mood || null, energyLevel: energyLevel ? parseInt(energyLevel) : null,
          isRestDay, notes: dayNotes || null, dietNotes: dietNotes || null,
        }),
      })
      const dayJson = await dayRes.json()
      const dayId = dayJson.data?.id
      if (!dayId) throw new Error('No day ID')

      // Delete existing workout exercises
      const old = await fetch(`/api/workout-days?date=${selectedDate}`).then((r) => r.json())
      for (const we of (old.data?.workoutExercises || [])) {
        await fetch(`/api/workout-exercises/${we.id}`, { method: 'DELETE' })
      }

      // Recreate
      for (const ex of exercises) {
        if (!ex.sets.length) continue
        await fetch('/api/workout-exercises', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ workoutDayId: dayId, exerciseId: ex.exerciseId, notes: ex.notes || null, sets: ex.sets }),
        })
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
      loadWorkout(selectedDate)
    } catch (e) { console.error(e) }
    finally { setSaving(false) }
  }

  return (
    <div className="page-container fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>Log Workout</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>Track exercises, nutrition, and daily stats</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input type="date" className="input-field" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} style={{ width: 160 }} />
          <button className="btn-accent" onClick={saveWorkout} disabled={saving}>
            {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : saved ? <Check size={16} /> : <Save size={16} />}
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save'}
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[...Array(3)].map((_, i) => <div key={i} className="shimmer" style={{ height: 80, borderRadius: 16 }} />)}
        </div>
      ) : (
        <>
          {/* Day Info */}
          <div className="glass-card" style={{ padding: 20, marginBottom: 20 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Day Info</h2>
            <div style={{ marginBottom: 16 }}>
              <button onClick={() => setIsRestDay(!isRestDay)} style={{
                padding: '6px 14px', borderRadius: 8, border: `1px solid ${isRestDay ? '#22c55e' : 'var(--border)'}`,
                background: isRestDay ? 'rgba(34,197,94,0.1)' : 'var(--bg-elevated)', color: isRestDay ? '#22c55e' : 'var(--text-muted)',
                cursor: 'pointer', fontSize: 13, fontWeight: 500,
              }}>
                {isRestDay ? '😴 Rest Day' : '🏋️ Training Day'}
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <div><label className="form-label">Body Weight (kg)</label><input className="input-field" type="number" placeholder="75.5" value={bodyWeight} onChange={(e) => setBodyWeight(e.target.value)} /></div>
              <div><label className="form-label">Duration (min)</label><input className="input-field" type="number" placeholder="60" value={workoutDuration} onChange={(e) => setWorkoutDuration(e.target.value)} /></div>
              <div><label className="form-label">Mood</label>
                <select className="input-field" value={mood} onChange={(e) => setMood(e.target.value)}>
                  <option value="">Select...</option>
                  {MOOD_OPTIONS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div><label className="form-label">Energy (1-5)</label><input className="input-field" type="number" min={1} max={5} value={energyLevel} onChange={(e) => setEnergyLevel(e.target.value)} /></div>
            </div>
            <div style={{ marginTop: 12 }}>
              <label className="form-label">Notes</label>
              <textarea className="input-field" placeholder="How did the session feel?" value={dayNotes} onChange={(e) => setDayNotes(e.target.value)} style={{ minHeight: 56 }} />
            </div>
          </div>

          {/* Calories */}
          <div className="glass-card" style={{ padding: 20, marginBottom: 20 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>🍽️ Nutrition</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
              <div><label className="form-label">Calories (kcal)</label><input className="input-field" type="number" placeholder="2500" value={totalCalories} onChange={(e) => setTotalCalories(e.target.value)} /></div>
              <div><label className="form-label">Protein (g)</label><input className="input-field" type="number" placeholder="180" value={protein} onChange={(e) => setProtein(e.target.value)} /></div>
              <div><label className="form-label">Carbs (g)</label><input className="input-field" type="number" placeholder="300" value={carbs} onChange={(e) => setCarbs(e.target.value)} /></div>
              <div><label className="form-label">Fats (g)</label><input className="input-field" type="number" placeholder="70" value={fats} onChange={(e) => setFats(e.target.value)} /></div>
              <div><label className="form-label">Water (L)</label><input className="input-field" type="number" step="0.1" placeholder="3.5" value={waterIntake} onChange={(e) => setWaterIntake(e.target.value)} /></div>
            </div>
          </div>

          {/* Exercises */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700 }}>🏋️ Exercises ({exercises.length})</h2>
              <button className="btn-accent" onClick={() => setShowPicker(true)}><Plus size={14} /> Add Exercise</button>
            </div>

            {exercises.length === 0 ? (
              <div className="glass-card" style={{ padding: 40, textAlign: 'center', border: '2px dashed var(--border)', background: 'transparent' }}>
                <p style={{ fontSize: 32, marginBottom: 8 }}>🏋️</p>
                <p style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: 15 }}>No exercises yet</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>Add from the exercise library to start logging</p>
                <button className="btn-accent" onClick={() => setShowPicker(true)}><Plus size={14} /> Add Exercise</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
                {exercises.map((ex, exIdx) => {
                  const vol = ex.sets.reduce((s, st) => s + st.weight * st.reps, 0)
                  const color = MUSCLE_GROUP_COLORS[ex.muscleGroup] || '#7c3aed'
                  return (
                    <div key={exIdx} className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                      <div
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', cursor: 'pointer', borderBottom: ex.isExpanded ? '1px solid var(--border)' : 'none' }}
                        onClick={() => toggleEx(exIdx)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 10, height: 10, borderRadius: 5, background: color, boxShadow: `0 0 8px ${color}88` }} />
                          <div>
                            <p style={{ fontSize: 14, fontWeight: 700 }}>{ex.exerciseName}</p>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ex.muscleGroup} · {ex.sets.length} sets · {Math.round(vol)}kg vol</p>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="btn-danger" onClick={(e) => { e.stopPropagation(); removeExercise(exIdx) }} style={{ padding: '4px 8px' }}><Trash2 size={12} /></button>
                          {ex.isExpanded ? <ChevronUp size={16} color="var(--text-muted)" /> : <ChevronDown size={16} color="var(--text-muted)" />}
                        </div>
                      </div>

                      {ex.isExpanded && (
                        <div style={{ padding: 16 }}>
                          <input className="input-field" placeholder="Exercise notes..." value={ex.notes}
                            onChange={(e) => setExercises((p) => p.map((ex2, i) => i === exIdx ? { ...ex2, notes: e.target.value } : ex2))}
                            style={{ marginBottom: 12 }}
                          />
                          <div style={{ display: 'grid', gridTemplateColumns: '36px 1fr 1fr 80px 32px', gap: 8, marginBottom: 8 }}>
                            {['Set', 'Weight (kg)', 'Reps', 'Rest (s)', ''].map((h) => (
                              <span key={h} style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{h}</span>
                            ))}
                          </div>
                          {ex.sets.map((set, setIdx) => (
                            <div key={setIdx} style={{ display: 'grid', gridTemplateColumns: '36px 1fr 1fr 80px 32px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                              <div
                                onClick={() => updateSet(exIdx, setIdx, 'completed', !set.completed)}
                                style={{ width: 30, height: 30, borderRadius: 8, background: set.completed ? 'rgba(124,58,237,0.2)' : 'var(--bg-elevated)', border: `1px solid ${set.completed ? '#7c3aed' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: set.completed ? '#a78bfa' : 'var(--text-muted)', cursor: 'pointer' }}
                              >{set.setNumber}</div>
                              <input className="input-field" type="number" placeholder="0" value={set.weight || ''} onChange={(e) => updateSet(exIdx, setIdx, 'weight', parseFloat(e.target.value) || 0)} style={{ padding: '8px 10px' }} />
                              <input className="input-field" type="number" placeholder="0" value={set.reps || ''} onChange={(e) => updateSet(exIdx, setIdx, 'reps', parseInt(e.target.value) || 0)} style={{ padding: '8px 10px' }} />
                              <input className="input-field" type="number" placeholder="60" value={set.restTime || ''} onChange={(e) => updateSet(exIdx, setIdx, 'restTime', parseInt(e.target.value) || 60)} style={{ padding: '8px 10px' }} />
                              <button onClick={() => removeSet(exIdx, setIdx)} style={{ width: 30, height: 30, borderRadius: 8, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={12} /></button>
                            </div>
                          ))}
                          <button className="btn-secondary" onClick={() => addSet(exIdx)} style={{ marginTop: 8, padding: '7px 14px', fontSize: 12 }}><Plus size={12} /> Add Set</button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn-accent" onClick={saveWorkout} disabled={saving} style={{ padding: '12px 28px' }}>
              {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : saved ? <Check size={16} /> : <Save size={16} />}
              {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Workout'}
            </button>
          </div>
        </>
      )}

      {/* Exercise Picker Modal */}
      {showPicker && (
        <div className="modal-overlay" onClick={() => setShowPicker(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Select Exercise</h3>
              <button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>
            <div style={{ position: 'relative', marginBottom: 12 }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input className="input-field" placeholder="Search exercises..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ paddingLeft: 36 }} autoFocus />
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
              {['All', ...MUSCLE_GROUPS].map((mg) => (
                <button key={mg} onClick={() => setFilterGroup(mg)} style={{ padding: '4px 10px', borderRadius: 20, border: `1px solid ${filterGroup === mg ? '#7c3aed' : 'var(--border)'}`, background: filterGroup === mg ? 'rgba(124,58,237,0.2)' : 'var(--bg-elevated)', color: filterGroup === mg ? '#a78bfa' : 'var(--text-muted)', cursor: 'pointer', fontSize: 12 }}>{mg}</button>
              ))}
            </div>
            <div style={{ maxHeight: 380, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filteredLibrary.map((ex) => (
                <div key={ex.id} onClick={() => addExercise(ex)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 10, cursor: 'pointer', transition: 'all 0.15s' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = '#7c3aed'; (e.currentTarget as HTMLElement).style.background = 'rgba(124,58,237,0.1)' }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 4, background: MUSCLE_GROUP_COLORS[ex.muscleGroup] || '#7c3aed' }} />
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 600 }}>{ex.name}</p>
                      <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ex.muscleGroup} · {ex.equipment || 'Bodyweight'}</p>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ex.defaultSets}×{ex.defaultReps}</span>
                </div>
              ))}
              {filteredLibrary.length === 0 && (
                <div className="empty-state"><p className="empty-state-desc">No exercises found</p></div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}

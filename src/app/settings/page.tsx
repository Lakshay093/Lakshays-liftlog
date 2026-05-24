'use client'

import { useState, useEffect } from 'react'
import { Download, Database, Target, Plus, Trash2, Check, Loader2, X } from 'lucide-react'

type Goal = {
  id: string
  title: string
  description: string | null
  targetValue: number | null
  currentValue: number | null
  unit: string | null
  category: string
  deadline: string | null
  achieved: boolean
}

const CATEGORY_OPTIONS = [
  { value: 'weight', label: '⚖️ Body Weight' },
  { value: 'calories', label: '🔥 Calories' },
  { value: 'volume', label: '🏋️ Total Volume' },
  { value: 'streak', label: '🔥 Streak' },
  { value: 'custom', label: '✨ Custom' },
]

const defaultGoalForm = {
  title: '',
  description: '',
  targetValue: '',
  unit: '',
  category: 'custom',
  deadline: '',
}

export default function SettingsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [showGoalForm, setShowGoalForm] = useState(false)
  const [goalForm, setGoalForm] = useState(defaultGoalForm)
  const [savingGoal, setSavingGoal] = useState(false)
  const [exportLoading, setExportLoading] = useState(false)

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((j) => {
        setGoals(j.data?.goals || [])
        setLoading(false)
      })
  }, [])

  const saveGoal = async () => {
    if (!goalForm.title) return
    setSavingGoal(true)
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'goal',
        title: goalForm.title,
        description: goalForm.description || null,
        targetValue: goalForm.targetValue ? parseFloat(goalForm.targetValue) : null,
        unit: goalForm.unit || null,
        category: goalForm.category,
        deadline: goalForm.deadline ? new Date(goalForm.deadline).toISOString() : null,
      }),
    })
    setSavingGoal(false)
    setShowGoalForm(false)
    setGoalForm(defaultGoalForm)
    const res = await fetch('/api/settings')
    const j = await res.json()
    setGoals(j.data?.goals || [])
  }

  const exportCSV = async () => {
    setExportLoading(true)
    const res = await fetch('/api/workout-days?limit=5000')
    const j = await res.json()
    const data: any[] = j.data || []

    const headers = [
      'Date',
      'Exercise',
      'Muscle Group',
      'Set No.',
      'Weight (kg)',
      'Reps',
      'Rest (s)',
      'Mood',
      'Energy Level',
      'Exercise Notes',
      'Calories (kcal)',
      'Protein (g)',
      'Carbs (g)',
      'Fats (g)',
      'Body Weight (kg)',
    ].join(',')

    const rows = [headers]

    for (const day of data) {
      const dateStr = new Date(day.date).toLocaleDateString()
      const calories = day.totalCalories || ''
      const protein = day.protein || ''
      const carbs = day.carbs || ''
      const fats = day.fats || ''
      const weight = day.bodyWeight || ''
      const mood = day.mood || ''
      const energy = day.energyLevel || ''

      const exercises = day.workoutExercises || []
      if (exercises.length === 0) {
        // If there are no exercises for this day (rest day or diet-only day),
        // write one row with blank exercise fields.
        rows.push([
          dateStr,
          '', // Exercise
          '', // Muscle Group
          '', // Set No.
          '', // Weight
          '', // Reps
          '', // Rest (s)
          mood,
          energy,
          '', // Exercise Notes
          calories,
          protein,
          carbs,
          fats,
          weight,
        ].join(','))
      } else {
        for (const we of exercises) {
          const exName = (we.exercise?.name || '').replace(/"/g, '""')
          const muscle = we.exercise?.muscleGroup || ''
          const exNotes = (we.notes || '').replace(/"/g, '""')
          const sets = we.sets || []

          if (sets.length === 0) {
            // Exercise logged but no sets added yet
            rows.push([
              dateStr,
              `"${exName}"`,
              muscle,
              '', // Set No.
              '', // Weight
              '', // Reps
              '', // Rest (s)
              mood,
              energy,
              `"${exNotes}"`,
              calories,
              protein,
              carbs,
              fats,
              weight,
            ].join(','))
          } else {
            for (const s of sets) {
              rows.push([
                dateStr,
                `"${exName}"`,
                muscle,
                s.setNumber || '',
                s.weight || 0,
                s.reps || 0,
                s.restTime !== null && s.restTime !== undefined ? s.restTime : '',
                mood,
                energy,
                `"${exNotes}"`,
                calories,
                protein,
                carbs,
                fats,
                weight,
              ].join(','))
            }
          }
        }
      }
    }

    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lakshay-liftlog-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setExportLoading(false)
  }


  return (
    <div className="page-container fade-in">
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>Settings</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>Manage goals, data export, and app preferences</p>
      </div>

      {/* App Info */}
      <div
        className="glass-card"
        style={{
          padding: 24,
          marginBottom: 20,
          background: 'linear-gradient(135deg, rgba(124,58,237,0.08), rgba(59,130,246,0.08))',
          border: '1px solid rgba(124,58,237,0.2)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img
            src="/logo.png"
            alt="Lakshays Liftlog"
            style={{
              width: 56,
              height: 56,
              objectFit: 'contain',
              flexShrink: 0,
              filter: 'drop-shadow(0 4px 15px rgba(124, 58, 237, 0.4))',
            }}
          />
          <div>
            <h2
              style={{
                fontSize: 20,
                fontWeight: 800,
                background: 'linear-gradient(135deg, #a78bfa, #60a5fa)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Lakshays Liftlog
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              Track every rep. Build every week. Progress without guesswork.
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <span className="badge badge-accent">v1.0.0</span>
              <span className="badge badge-success">Single User</span>
              <span className="badge badge-info">No Auth Required</span>
            </div>
          </div>
        </div>
      </div>

      {/* Data Export */}
      <div className="glass-card" style={{ padding: 20, marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Data Management</h2>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            className="btn-secondary"
            onClick={exportCSV}
            disabled={exportLoading}
            style={{ padding: '12px 20px' }}
          >
            {exportLoading ? <Loader2 size={14} /> : <Download size={14} />}
            Export Workouts as CSV
          </button>
          <div
            style={{
              padding: '12px 20px',
              background: 'rgba(234, 179, 8, 0.08)',
              border: '1px solid rgba(234, 179, 8, 0.2)',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Database size={14} color="#fbbf24" />
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              SQLite database at <code style={{ color: '#a78bfa', fontSize: 12 }}>prisma/dev.db</code>
            </span>
          </div>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>
          💡 For production: Set DATABASE_URL to a PostgreSQL connection string in your .env file
        </p>
      </div>

      {/* Goals */}
      <div className="glass-card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Goals</h2>
          <button className="btn-accent" onClick={() => setShowGoalForm(!showGoalForm)} style={{ padding: '7px 14px', fontSize: 12 }}>
            <Plus size={12} /> Add Goal
          </button>
        </div>

        {showGoalForm && (
          <div style={{ padding: 16, background: 'var(--bg-elevated)', borderRadius: 12, border: '1px solid var(--border)', marginBottom: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="form-label">Goal Title</label>
                <input className="input-field" placeholder="e.g. Bench 100kg" value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Category</label>
                  <select className="input-field" value={goalForm.category} onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value })}>
                    {CATEGORY_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Target Deadline</label>
                  <input className="input-field" type="date" value={goalForm.deadline} onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Target Value</label>
                  <input className="input-field" type="number" placeholder="100" value={goalForm.targetValue} onChange={(e) => setGoalForm({ ...goalForm, targetValue: e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Unit</label>
                  <input className="input-field" placeholder="kg, reps, days..." value={goalForm.unit} onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="form-label">Notes</label>
                <input className="input-field" placeholder="Additional notes..." value={goalForm.description} onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="btn-secondary" onClick={() => setShowGoalForm(false)}>Cancel</button>
                <button className="btn-accent" onClick={saveGoal} disabled={savingGoal || !goalForm.title}>
                  {savingGoal ? <Loader2 size={12} /> : <Check size={12} />}
                  Save Goal
                </button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="shimmer" style={{ height: 80, borderRadius: 12 }} />
        ) : goals.length === 0 ? (
          <div className="empty-state" style={{ padding: 24 }}>
            <span className="empty-state-icon">🎯</span>
            <p className="empty-state-title">No goals set yet</p>
            <p className="empty-state-desc">Add a goal to track your progress toward specific targets</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {goals.map((g) => (
              <div
                key={g.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  background: g.achieved ? 'rgba(34,197,94,0.08)' : 'var(--bg-elevated)',
                  border: `1px solid ${g.achieved ? 'rgba(34,197,94,0.3)' : 'var(--border)'}`,
                  borderRadius: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 18 }}>
                    {CATEGORY_OPTIONS.find((c) => c.value === g.category)?.label.split(' ')[0] || '🎯'}
                  </span>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{g.title}</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {g.targetValue ? `Target: ${g.targetValue} ${g.unit || ''}` : ''}
                      {g.deadline ? ` · Due: ${new Date(g.deadline).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                </div>
                {g.achieved && <span className="badge badge-success"><Check size={10} /> Achieved</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stack Info */}
      <div className="glass-card" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Tech Stack</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
          {[
            { label: 'Framework', value: 'Next.js 14' },
            { label: 'Styling', value: 'Tailwind CSS' },
            { label: 'Database', value: 'SQLite / PostgreSQL' },
            { label: 'ORM', value: 'Prisma 5' },
            { label: 'Charts', value: 'Recharts' },
            { label: 'Deploy', value: 'Vercel / Railway' },
          ].map((s) => (
            <div key={s.label} style={{ padding: '10px 14px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <p style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>{s.label}</p>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{s.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Target, Save, Loader2 } from 'lucide-react'

type CalorieData = {
  recentDays: { date: string; calories: number; protein: number; carbs: number; fats: number; water: number; weight: number | null }[]
  averages: { avgCalories: number; avgProtein: number; avgCarbs: number; avgFats: number }
  bodyWeightHistory: { date: string; weight: number | null }[]
}

type DietPlan = {
  mode: string
  targetCalories: number
  targetProtein: number
  targetCarbs: number
  targetFats: number
}

export default function DietPage() {
  const [data, setData] = useState<CalorieData | null>(null)
  const [plan, setPlan] = useState<DietPlan | null>(null)
  const [loading, setLoading] = useState(true)
  const [showPlanForm, setShowPlanForm] = useState(false)
  const [savingPlan, setSavingPlan] = useState(false)
  const [planForm, setPlanForm] = useState<DietPlan>({
    mode: 'maintenance',
    targetCalories: 2500,
    targetProtein: 160,
    targetCarbs: 300,
    targetFats: 70,
  })

  useEffect(() => {
    Promise.all([
      fetch('/api/calories').then((r) => r.json()),
      fetch('/api/settings').then((r) => r.json()),
    ]).then(([cal, settings]) => {
      setData(cal.data)
      if (settings.data?.plan) {
        setPlan(settings.data.plan)
        setPlanForm(settings.data.plan)
      }
      setLoading(false)
    })
  }, [])

  const savePlan = async () => {
    setSavingPlan(true)
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'dietPlan', ...planForm }),
    })
    setPlan(planForm)
    setShowPlanForm(false)
    setSavingPlan(false)
  }

  const today = data?.recentDays[data.recentDays.length - 1]
  const macros = today
    ? [
        { name: 'Protein', value: today.protein, color: '#3b82f6', unit: 'g' },
        { name: 'Carbs', value: today.carbs, color: '#eab308', unit: 'g' },
        { name: 'Fats', value: today.fats, color: '#f97316', unit: 'g' },
      ]
    : []

  const modeColors: Record<string, string> = {
    bulking: '#22c55e',
    maintenance: '#7c3aed',
    cutting: '#ef4444',
  }

  const modeSuggested = (mode: string, weight = 75) => {
    const multipliers: Record<string, number> = { bulking: 18, maintenance: 15, cutting: 12 }
    return Math.round((multipliers[mode] || 15) * weight)
  }

  return (
    <div className="page-container fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>Diet Tracker</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>Track macros, calories, and diet goals</p>
        </div>
        <button className="btn-accent" onClick={() => setShowPlanForm(!showPlanForm)}>
          <Target size={14} /> {plan ? 'Edit Diet Plan' : 'Set Diet Plan'}
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {[...Array(3)].map((_, i) => <div key={i} className="shimmer" style={{ height: 160, borderRadius: 16 }} />)}
        </div>
      ) : (
        <>
          {/* Diet Plan Card */}
          {plan && !showPlanForm && (
            <div
              style={{
                padding: 20,
                background: `rgba(${plan.mode === 'bulking' ? '34,197,94' : plan.mode === 'cutting' ? '239,68,68' : '124,58,237'}, 0.08)`,
                border: `1px solid ${modeColors[plan.mode] || '#7c3aed'}33`,
                borderRadius: 16,
                marginBottom: 20,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>
                    {plan.mode === 'bulking' ? '📈' : plan.mode === 'cutting' ? '📉' : '⚖️'}
                  </span>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                      {plan.mode} Mode
                    </h3>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Active diet plan</p>
                  </div>
                </div>
                <span style={{ fontSize: 20, fontWeight: 800, color: modeColors[plan.mode] || '#7c3aed' }}>
                  {plan.targetCalories.toLocaleString()} kcal/day
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {[
                  { label: 'Protein Target', value: `${plan.targetProtein}g`, color: '#3b82f6' },
                  { label: 'Carbs Target', value: `${plan.targetCarbs}g`, color: '#eab308' },
                  { label: 'Fats Target', value: `${plan.targetFats}g`, color: '#f97316' },
                ].map((m) => (
                  <div key={m.label} style={{ padding: '10px 14px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>{m.label}</p>
                    <p style={{ fontSize: 18, fontWeight: 700, color: m.color }}>{m.value}</p>
                    {today && (
                      <div className="progress-bar" style={{ marginTop: 6 }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${Math.min(100, Math.round((m.label.includes('Protein') ? today.protein : m.label.includes('Carbs') ? today.carbs : today.fats) / (m.label.includes('Protein') ? plan.targetProtein : m.label.includes('Carbs') ? plan.targetCarbs : plan.targetFats) * 100))}%`,
                            background: m.color,
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Diet Plan Form */}
          {showPlanForm && (
            <div className="glass-card" style={{ padding: 20, marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Configure Diet Plan</h3>

              {/* Mode selector */}
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                {['bulking', 'maintenance', 'cutting'].map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setPlanForm({ ...planForm, mode: m, targetCalories: modeSuggested(m) })
                    }}
                    style={{
                      flex: 1,
                      padding: '12px',
                      borderRadius: 10,
                      border: `2px solid ${planForm.mode === m ? modeColors[m] : 'var(--border)'}`,
                      background: planForm.mode === m ? `${modeColors[m]}22` : 'var(--bg-elevated)',
                      color: planForm.mode === m ? modeColors[m] : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: 13,
                      textTransform: 'capitalize',
                    }}
                  >
                    {m === 'bulking' ? '📈' : m === 'cutting' ? '📉' : '⚖️'} {m}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                <div>
                  <label className="form-label">Target Calories (kcal)</label>
                  <input className="input-field" type="number" value={planForm.targetCalories} onChange={(e) => setPlanForm({ ...planForm, targetCalories: +e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Protein (g)</label>
                  <input className="input-field" type="number" value={planForm.targetProtein} onChange={(e) => setPlanForm({ ...planForm, targetProtein: +e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Carbs (g)</label>
                  <input className="input-field" type="number" value={planForm.targetCarbs} onChange={(e) => setPlanForm({ ...planForm, targetCarbs: +e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Fats (g)</label>
                  <input className="input-field" type="number" value={planForm.targetFats} onChange={(e) => setPlanForm({ ...planForm, targetFats: +e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
                <button className="btn-secondary" onClick={() => setShowPlanForm(false)}>Cancel</button>
                <button className="btn-accent" onClick={savePlan} disabled={savingPlan}>
                  {savingPlan ? <Loader2 size={14} /> : <Save size={14} />}
                  Save Plan
                </button>
              </div>
            </div>
          )}

          {/* Today summary */}
          {today && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 20 }}>
              {[
                { label: "Today's Calories", value: `${today.calories || 0}`, unit: 'kcal', color: '#f97316', icon: '🔥' },
                { label: 'Protein', value: `${today.protein || 0}`, unit: 'g', color: '#3b82f6', icon: '🥩' },
                { label: 'Carbs', value: `${today.carbs || 0}`, unit: 'g', color: '#eab308', icon: '🍞' },
                { label: 'Fats', value: `${today.fats || 0}`, unit: 'g', color: '#f97316', icon: '🥑' },
                { label: 'Water', value: `${today.water || 0}`, unit: 'L', color: '#06b6d4', icon: '💧' },
              ].map((s) => (
                <div key={s.label} className="stat-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.label}</span>
                    <span style={{ fontSize: 16 }}>{s.icon}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                    <span style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.unit}</span>
                  </div>
                  {plan && s.label === "Today's Calories" && (
                    <div>
                      <div className="progress-bar" style={{ marginTop: 8 }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${Math.min(100, Math.round((today.calories / plan.targetCalories) * 100))}%`,
                            background: s.color,
                          }}
                        />
                      </div>
                      <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                        {Math.round((today.calories / plan.targetCalories) * 100)}% of target
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 7-day calorie bar chart */}
          <div className="chart-container" style={{ marginBottom: 20 }}>
            <h2 className="section-title" style={{ marginBottom: 16 }}>7-Day Nutrition Overview</h2>
            {data?.recentDays && data.recentDays.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.recentDays}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 10 }}
                    labelStyle={{ color: 'var(--text-muted)', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="calories" name="Calories" fill="#7c3aed" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="protein" name="Protein (g)" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="carbs" name="Carbs (g)" fill="#eab308" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">
                <span className="empty-state-icon">🍽️</span>
                <p className="empty-state-title">No nutrition data yet</p>
                <p className="empty-state-desc">Log your calories in the workout form each day</p>
              </div>
            )}
          </div>

          {/* 30-day averages */}
          {data?.averages && data.averages.avgCalories > 0 && (
            <div className="glass-card" style={{ padding: 20 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>30-Day Averages</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                {[
                  { label: 'Avg Calories', value: data.averages.avgCalories, unit: 'kcal', color: '#f97316' },
                  { label: 'Avg Protein', value: data.averages.avgProtein, unit: 'g', color: '#3b82f6' },
                  { label: 'Avg Carbs', value: data.averages.avgCarbs, unit: 'g', color: '#eab308' },
                  { label: 'Avg Fats', value: data.averages.avgFats, unit: 'g', color: '#f97316' },
                ].map((a) => (
                  <div key={a.label} style={{ padding: '14px', background: 'var(--bg-elevated)', borderRadius: 12, border: '1px solid var(--border)' }}>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{a.label}</p>
                    <p style={{ fontSize: 20, fontWeight: 800, color: a.color }}>{a.value.toLocaleString()}</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.unit}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

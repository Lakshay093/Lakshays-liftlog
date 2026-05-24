'use client'

import { useEffect, useState } from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { TrendingUp, Award, ChevronDown } from 'lucide-react'
import { MUSCLE_GROUP_COLORS } from '@/lib/constants'

type AnalyticsData = {
  exercises: { id: string; name: string; muscleGroup: string; sessionCount: number; lastVolume: number; maxWeight: number }[]
  muscleGroupVolume: { name: string; value: number }[]
  volumeTrend: { date: string; volume: number }[]
}

type ExerciseDetail = {
  records: { date: string; weight: number; volume: number; reps: number; e1rm: number; isPR: boolean }[]
  pr: { maxWeight: number; totalVolume: number; bestReps: number } | null
  vsLastSession: { diff: number; pct: number } | null
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px' }}>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ fontSize: 13, fontWeight: 600, color: p.color }}>
            {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<AnalyticsData | null>(null)
  const [selectedExercise, setSelectedExercise] = useState<string>('')
  const [detail, setDetail] = useState<ExerciseDetail | null>(null)
  const [days, setDays] = useState(90)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [tab, setTab] = useState<'volume' | 'weight' | 'reps' | 'e1rm'>('volume')

  useEffect(() => {
    setLoading(true)
    fetch(`/api/analytics?days=${days}`)
      .then((r) => r.json())
      .then((j) => {
        setOverview(j.data)
        setLoading(false)
      })
  }, [days])

  useEffect(() => {
    if (!selectedExercise) return
    setDetailLoading(true)
    fetch(`/api/analytics?exerciseId=${selectedExercise}&days=${days}`)
      .then((r) => r.json())
      .then((j) => {
        setDetail(j.data)
        setDetailLoading(false)
      })
  }, [selectedExercise, days])

  const pieColors = Object.values(MUSCLE_GROUP_COLORS)

  return (
    <div className="page-container fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>Progress Analytics</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>Track your progressive overload over time</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {[30, 60, 90, 180, 365].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                border: `1px solid ${days === d ? '#7c3aed' : 'var(--border)'}`,
                background: days === d ? 'rgba(124, 58, 237, 0.2)' : 'var(--bg-elevated)',
                color: days === d ? '#a78bfa' : 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {[...Array(4)].map((_, i) => <div key={i} className="shimmer" style={{ height: 200, borderRadius: 16 }} />)}
        </div>
      ) : (
        <>
          {/* Volume trend */}
          <div className="chart-container" style={{ marginBottom: 20 }}>
            <div className="section-header">
              <h2 className="section-title">Total Volume Lifted (Last {days} days)</h2>
              <TrendingUp size={16} color="#7c3aed" />
            </div>
            {overview?.volumeTrend && overview.volumeTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={overview.volumeTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="volume" name="Volume (kg)" fill="#7c3aed" radius={[4, 4, 0, 0]}>
                    {overview.volumeTrend.map((_, i) => (
                      <Cell key={i} fill={i === overview.volumeTrend.length - 1 ? '#a78bfa' : '#7c3aed'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">
                <span className="empty-state-icon">📊</span>
                <p className="empty-state-title">No workout data yet</p>
                <p className="empty-state-desc">Start logging workouts to see your volume trend</p>
              </div>
            )}
          </div>

          {/* Muscle group breakdown + exercise table */}
          <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20, marginBottom: 20 }}>
            {/* Pie chart */}
            <div className="chart-container">
              <h2 className="section-title" style={{ marginBottom: 16 }}>Muscle Balance</h2>
              {overview?.muscleGroupVolume && overview.muscleGroupVolume.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={overview.muscleGroupVolume}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {overview.muscleGroupVolume.map((entry, i) => (
                          <Cell key={i} fill={MUSCLE_GROUP_COLORS[entry.name] || pieColors[i % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: any) => [`${Number(v || 0).toLocaleString()}kg`, 'Volume']} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {overview.muscleGroupVolume.sort((a, b) => b.value - a.value).map((mg) => (
                      <div key={mg.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ width: 8, height: 8, borderRadius: 4, background: MUSCLE_GROUP_COLORS[mg.name] || '#7c3aed' }} />
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{mg.name}</span>
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                          {(mg.value / 1000).toFixed(1)}t
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="empty-state" style={{ padding: 24 }}>
                  <p className="empty-state-desc">No data yet</p>
                </div>
              )}
            </div>

            {/* Exercise list */}
            <div className="glass-card" style={{ padding: 20 }}>
              <h2 className="section-title" style={{ marginBottom: 16 }}>Exercise Progress</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
                {overview?.exercises?.sort((a, b) => b.lastVolume - a.lastVolume).map((ex) => (
                  <div
                    key={ex.id}
                    onClick={() => setSelectedExercise(selectedExercise === ex.id ? '' : ex.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      background: selectedExercise === ex.id ? 'rgba(124, 58, 237, 0.15)' : 'var(--bg-elevated)',
                      border: `1px solid ${selectedExercise === ex.id ? '#7c3aed' : 'var(--border)'}`,
                      borderRadius: 10,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 8, height: 8, borderRadius: 4, background: MUSCLE_GROUP_COLORS[ex.muscleGroup] || '#7c3aed' }} />
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{ex.name}</p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ex.muscleGroup} · {ex.sessionCount} sessions</p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: 13, fontWeight: 700, color: '#7c3aed' }}>{ex.maxWeight}kg</p>
                      <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>max weight</p>
                    </div>
                  </div>
                ))}

                {!overview?.exercises?.length && (
                  <div className="empty-state" style={{ padding: 24 }}>
                    <p className="empty-state-desc">No exercise data yet. Start logging workouts!</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Exercise detail chart */}
          {selectedExercise && (
            <div className="chart-container" style={{ marginBottom: 20 }}>
              {detailLoading ? (
                <div className="shimmer" style={{ height: 200, borderRadius: 12 }} />
              ) : detail ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <h2 className="section-title">
                        {overview?.exercises.find((e) => e.id === selectedExercise)?.name}
                      </h2>
                      {detail.pr && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <span className="badge badge-accent">PR: {detail.pr.maxWeight}kg</span>
                          <span className="badge badge-success">{detail.pr.bestReps} best reps</span>
                        </div>
                      )}
                    </div>
                    {detail.vsLastSession && (
                      <div
                        style={{
                          padding: '8px 14px',
                          background: detail.vsLastSession.pct >= 0 ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                          border: `1px solid ${detail.vsLastSession.pct >= 0 ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
                          borderRadius: 10,
                          fontSize: 13,
                          fontWeight: 600,
                          color: detail.vsLastSession.pct >= 0 ? '#4ade80' : '#f87171',
                        }}
                      >
                        {detail.vsLastSession.pct >= 0 ? '📈' : '📉'} {detail.vsLastSession.pct >= 0 ? '+' : ''}{detail.vsLastSession.pct}% vs last session
                      </div>
                    )}
                  </div>

                  {/* Chart tabs */}
                  <div className="tab-nav" style={{ maxWidth: 360, marginBottom: 16 }}>
                    {(['volume', 'weight', 'reps', 'e1rm'] as const).map((t) => (
                      <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                        {t === 'e1rm' ? '1RM Est.' : t.charAt(0).toUpperCase() + t.slice(1)}
                      </button>
                    ))}
                  </div>

                  {detail.records.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={detail.records}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                        <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Line
                          type="monotone"
                          dataKey={tab}
                          name={tab === 'e1rm' ? '1RM Estimate' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                          stroke="#7c3aed"
                          strokeWidth={2.5}
                          dot={(props: any) => {
                            const { cx, cy, payload } = props
                            return payload.isPR ? (
                              <circle key={`dot-${cx}-${cy}`} cx={cx} cy={cy} r={6} fill="#fbbf24" stroke="#fbbf24" />
                            ) : (
                              <circle key={`dot-${cx}-${cy}`} cx={cx} cy={cy} r={3} fill="#7c3aed" />
                            )
                          }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state" style={{ padding: 24 }}>
                      <p className="empty-state-desc">No data for selected range</p>
                    </div>
                  )}
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                    🌟 Yellow dots indicate personal records
                  </p>
                </>
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Flame,
  Dumbbell,
  TrendingUp,
  Calendar,
  Zap,
  Target,
  Award,
  Activity,
  ChevronRight,
  Plus,
  Scale,
} from 'lucide-react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { MOTIVATIONAL_QUOTES, MUSCLE_GROUP_COLORS } from '@/lib/constants'
import { format } from 'date-fns'

type DashboardData = {
  todayWorkout: any
  todayVolume: number
  weekWorkoutCount: number
  monthWorkoutCount: number
  streak: number
  totalExercises: number
  totalSets: number
  allTimeVolume: number
  consistencyScore: number
  caloriesTrend: { date: string; calories: number; protein: number }[]
  bodyWeightHistory: { date: string; weight: number | null }[]
  personalRecords: { exercise: { name: string; muscleGroup: string } }[]
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          padding: '10px 14px',
        }}
      >
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ fontSize: 13, fontWeight: 600, color: p.color }}>
            {p.name}: {p.value.toLocaleString()}
            {p.name === 'Calories' ? ' kcal' : p.name === 'Protein' ? 'g' : ''}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [quote] = useState(
    MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)]
  )
  const today = format(new Date(), 'EEEE, MMMM d, yyyy')

  useEffect(() => {
    Promise.all([
      fetch('/api/dashboard').then((r) => r.json()),
      fetch('/api/suggestions').then((r) => r.json()),
    ]).then(([dash, sugg]) => {
      setData(dash.data)
      setSuggestions(sugg.data || [])
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className="shimmer" style={{ height: 100, borderRadius: 16 }} />
          ))}
        </div>
      </div>
    )
  }

  const stats = [
    {
      label: 'Workout Streak',
      value: `${data?.streak || 0}`,
      unit: 'days',
      icon: Flame,
      color: '#f97316',
      bg: 'rgba(249, 115, 22, 0.1)',
      border: 'rgba(249, 115, 22, 0.2)',
    },
    {
      label: 'This Week',
      value: `${data?.weekWorkoutCount || 0}`,
      unit: 'sessions',
      icon: Calendar,
      color: '#3b82f6',
      bg: 'rgba(59, 130, 246, 0.1)',
      border: 'rgba(59, 130, 246, 0.2)',
    },
    {
      label: 'This Month',
      value: `${data?.monthWorkoutCount || 0}`,
      unit: 'workouts',
      icon: Activity,
      color: '#22c55e',
      bg: 'rgba(34, 197, 94, 0.1)',
      border: 'rgba(34, 197, 94, 0.2)',
    },
    {
      label: 'Today Volume',
      value: data?.todayVolume ? `${(data.todayVolume / 1000).toFixed(1)}` : '0',
      unit: 'tons',
      icon: Dumbbell,
      color: '#7c3aed',
      bg: 'rgba(124, 58, 237, 0.1)',
      border: 'rgba(124, 58, 237, 0.2)',
    },
    {
      label: 'Consistency',
      value: `${data?.consistencyScore || 0}`,
      unit: '%',
      icon: Target,
      color: '#ec4899',
      bg: 'rgba(236, 72, 153, 0.1)',
      border: 'rgba(236, 72, 153, 0.2)',
    },
    {
      label: 'All-time Volume',
      value: data?.allTimeVolume ? `${Math.round(data.allTimeVolume / 1000)}` : '0',
      unit: 'kg total',
      icon: TrendingUp,
      color: '#06b6d4',
      bg: 'rgba(6, 182, 212, 0.1)',
      border: 'rgba(6, 182, 212, 0.2)',
    },
  ]

  return (
    <div className="page-container fade-in">
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 800,
                background: 'linear-gradient(135deg, #a78bfa, #60a5fa)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: 4,
              }}
            >
              Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, Lakshay! 👋
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{today}</p>
          </div>
          <Link href="/workout">
            <button className="btn-accent">
              <Plus size={16} />
              Log Workout
            </button>
          </Link>
        </div>

        {/* Motivational quote */}
        <div
          style={{
            marginTop: 16,
            padding: '14px 18px',
            background: 'rgba(124, 58, 237, 0.08)',
            border: '1px solid rgba(124, 58, 237, 0.2)',
            borderRadius: 12,
            borderLeft: '3px solid #7c3aed',
          }}
        >
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
            "{quote}"
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="stat-card"
              style={{ borderColor: stat.border, background: stat.bg }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{stat.label}</span>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: stat.bg,
                    border: `1px solid ${stat.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={16} color={stat.color} />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ fontSize: 28, fontWeight: 800, color: stat.color }}>{stat.value}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{stat.unit}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Main content grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Calorie Trend Chart */}
        <div className="chart-container">
          <div className="section-header">
            <h2 className="section-title">Calorie Trend (7 days)</h2>
          </div>
           {(data?.caloriesTrend?.length || 0) > 0 ? (
             <ResponsiveContainer width="100%" height={200}>
               <BarChart data={data?.caloriesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="calories" name="Calories" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                <Bar dataKey="protein" name="Protein" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">
              <span className="empty-state-icon">📊</span>
              <p className="empty-state-title">No calorie data yet</p>
              <p className="empty-state-desc">Log your first meal to see the trend</p>
            </div>
          )}
        </div>

        {/* Today's Workout Summary */}
        <div className="glass-card" style={{ padding: 20 }}>
          <div className="section-header">
            <h2 className="section-title">Today's Workout</h2>
            <Link href={`/workout?date=${format(new Date(), 'yyyy-MM-dd')}`}>
              <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }}>
                {data?.todayWorkout ? 'Edit' : 'Add'} <ChevronRight size={14} />
              </button>
            </Link>
          </div>

          {(data?.todayWorkout?.workoutExercises?.length || 0) > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data?.todayWorkout?.workoutExercises?.slice(0, 5).map((we: any) => {
                const totalVol = we.sets?.reduce((s: number, set: any) => s + (set.weight || 0) * (set.reps || 0), 0) || 0
                const mg = we.exercise?.muscleGroup || 'Other'
                return (
                  <div
                    key={we.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      background: 'var(--bg-elevated)',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          background: MUSCLE_GROUP_COLORS[mg] || '#7c3aed',
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                          {we.exercise?.name}
                        </p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {we.sets?.length || 0} sets
                        </p>
                      </div>
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#7c3aed' }}>
                      {Math.round(totalVol)}kg vol
                    </span>
                  </div>
                )
              })}
              {(data?.todayWorkout?.workoutExercises?.length || 0) > 5 && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
                  +{(data?.todayWorkout?.workoutExercises?.length || 0) - 5} more exercises
                </p>
              )}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '24px' }}>
              <span className="empty-state-icon">🏋️</span>
              <p className="empty-state-title">No workout logged today</p>
              <Link href="/workout">
                <button className="btn-accent" style={{ marginTop: 8 }}>
                  <Plus size={14} /> Start Workout
                </button>
              </Link>
            </div>
          )}

          {/* Calorie summary */}
          {data?.todayWorkout?.totalCalories && (
            <div
              style={{
                marginTop: 12,
                padding: '12px 14px',
                background: 'rgba(34, 197, 94, 0.08)',
                border: '1px solid rgba(34, 197, 94, 0.2)',
                borderRadius: 10,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Calories Today</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: '#22c55e' }}>
                {data?.todayWorkout?.totalCalories?.toLocaleString()} kcal
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Smart Suggestions + PRs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Suggestions */}
        <div className="glass-card" style={{ padding: 20 }}>
          <div className="section-header">
            <h2 className="section-title">Smart Suggestions</h2>
            <span className="badge badge-accent"><Zap size={10} /> AI</span>
          </div>
          {suggestions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {suggestions.slice(0, 4).map((s, i) => (
                <div
                  key={i}
                  style={{
                    padding: '12px 14px',
                    background: s.priority === 'high'
                      ? 'rgba(124, 58, 237, 0.08)'
                      : s.priority === 'medium'
                      ? 'rgba(234, 179, 8, 0.06)'
                      : 'var(--bg-elevated)',
                    border: `1px solid ${s.priority === 'high' ? 'rgba(124, 58, 237, 0.2)' : s.priority === 'medium' ? 'rgba(234, 179, 8, 0.2)' : 'var(--border)'}`,
                    borderRadius: 10,
                  }}
                >
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {s.icon} {s.message}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 24 }}>
              <p className="empty-state-desc">Log some workouts to get personalized suggestions</p>
            </div>
          )}
        </div>

        {/* Personal Records */}
        <div className="glass-card" style={{ padding: 20 }}>
          <div className="section-header">
            <h2 className="section-title">Recent PRs</h2>
            <span className="pr-badge"><Award size={10} /> Records</span>
          </div>
           {(data?.personalRecords?.length || 0) > 0 ? (
             <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
               {data?.personalRecords?.map((pr: any, i) => (
                 <div
                   key={i}
                   style={{
                     display: 'flex',
                     alignItems: 'center',
                     gap: 12,
                     padding: '10px 14px',
                     background: 'rgba(234, 179, 8, 0.06)',
                     border: '1px solid rgba(234, 179, 8, 0.2)',
                     borderRadius: 10,
                   }}
                 >
                   <Award size={16} color="#fbbf24" />
                   <div>
                     <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                       {pr.exercise?.name}
                     </p>
                     <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{pr.exercise?.muscleGroup}</p>
                   </div>
                 </div>
               ))}
             </div>
          ) : (
            <div className="empty-state" style={{ padding: 24 }}>
              <span className="empty-state-icon">🏆</span>
              <p className="empty-state-title">No PRs yet</p>
              <p className="empty-state-desc">Start logging workouts to track your personal records!</p>
            </div>
          )}
        </div>
      </div>

      {/* Body Weight Chart */}
      {(data?.bodyWeightHistory?.length || 0) > 1 && (
        <div className="chart-container">
          <div className="section-header">
            <h2 className="section-title">Body Weight Trend</h2>
            <Scale size={16} color="var(--text-muted)" />
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={data?.bodyWeightHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} domain={['dataMin - 1', 'dataMax + 1']} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="weight"
                name="Weight"
                stroke="#7c3aed"
                strokeWidth={2}
                dot={{ fill: '#7c3aed', strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

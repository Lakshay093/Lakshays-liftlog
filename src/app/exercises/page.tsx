'use client'

import { useEffect, useState } from 'react'
import { Plus, Search, Edit2, Trash2, X, Check, Loader2 } from 'lucide-react'
import { MUSCLE_GROUPS, EQUIPMENT_TYPES, MUSCLE_GROUP_COLORS, MUSCLE_GROUP_ICONS } from '@/lib/constants'

type Exercise = {
  id: string
  name: string
  muscleGroup: string
  equipment: string | null
  defaultSets: number
  defaultReps: number
  instructions: string | null
  isCustom: boolean
}

const defaultForm = {
  name: '',
  muscleGroup: 'Chest',
  equipment: 'Barbell',
  defaultSets: 3,
  defaultReps: 10,
  instructions: '',
}

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterGroup, setFilterGroup] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const res = await fetch('/api/exercises')
    const j = await res.json()
    setExercises(j.data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = exercises.filter((ex) => {
    const mg = filterGroup === 'All' || ex.muscleGroup === filterGroup
    const s = !search || ex.name.toLowerCase().includes(search.toLowerCase()) || ex.muscleGroup.toLowerCase().includes(search.toLowerCase())
    return mg && s
  })

  const grouped: Record<string, Exercise[]> = {}
  for (const ex of filtered) {
    if (!grouped[ex.muscleGroup]) grouped[ex.muscleGroup] = []
    grouped[ex.muscleGroup].push(ex)
  }

  const openAdd = () => {
    setEditId(null)
    setForm(defaultForm)
    setShowModal(true)
  }

  const openEdit = (ex: Exercise) => {
    setEditId(ex.id)
    setForm({
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      equipment: ex.equipment || 'Barbell',
      defaultSets: ex.defaultSets,
      defaultReps: ex.defaultReps,
      instructions: ex.instructions || '',
    })
    setShowModal(true)
  }

  const save = async () => {
    if (!form.name || !form.muscleGroup) return
    setSaving(true)
    const url = editId ? `/api/exercises/${editId}` : '/api/exercises'
    const method = editId ? 'PATCH' : 'POST'
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    setShowModal(false)
    load()
  }

  const del = async (id: string) => {
    if (!confirm('Delete this exercise? This cannot be undone.')) return
    await fetch(`/api/exercises/${id}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="page-container fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>Exercise Library</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>
            {exercises.length} exercises · {exercises.filter((e) => e.isCustom).length} custom
          </p>
        </div>
        <button className="btn-accent" onClick={openAdd}>
          <Plus size={14} /> Add Exercise
        </button>
      </div>

      {/* Search + filter */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="input-field"
            placeholder="Search exercises..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>
        <select className="input-field" value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)} style={{ maxWidth: 160 }}>
          <option value="All">All Groups</option>
          {MUSCLE_GROUPS.map((mg) => <option key={mg}>{mg}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[...Array(4)].map((_, i) => <div key={i} className="shimmer" style={{ height: 80, borderRadius: 16 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state glass-card" style={{ padding: 48 }}>
          <span className="empty-state-icon">🏋️</span>
          <p className="empty-state-title">No exercises found</p>
          <p className="empty-state-desc">Try a different search or add a custom exercise</p>
          <button className="btn-accent" onClick={openAdd} style={{ marginTop: 12 }}>
            <Plus size={14} /> Add Exercise
          </button>
        </div>
      ) : (
        Object.entries(grouped).sort().map(([group, exs]) => (
          <div key={group} style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span style={{ fontSize: 18 }}>{MUSCLE_GROUP_ICONS[group]}</span>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{group}</h2>
              <div style={{ width: 4, height: 4, borderRadius: 2, background: MUSCLE_GROUP_COLORS[group] || '#7c3aed' }} />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{exs.length} exercises</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
              {exs.map((ex) => (
                <div
                  key={ex.id}
                  className="glass-card"
                  style={{ padding: 16, borderLeft: `3px solid ${MUSCLE_GROUP_COLORS[ex.muscleGroup] || '#7c3aed'}` }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div>
                      <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                        {ex.name}
                        {ex.isCustom && (
                          <span className="badge badge-accent" style={{ marginLeft: 8, fontSize: 9 }}>Custom</span>
                        )}
                      </p>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ex.equipment || 'Bodyweight'}</p>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => openEdit(ex)}
                        style={{
                          width: 28, height: 28, borderRadius: 8,
                          border: '1px solid var(--border)', background: 'var(--bg-elevated)',
                          color: 'var(--text-muted)', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <Edit2 size={12} />
                      </button>
                      {ex.isCustom && (
                        <button
                          onClick={() => del(ex.id)}
                          style={{
                            width: 28, height: 28, borderRadius: 8,
                            border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)',
                            color: '#ef4444', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <span className="badge badge-accent">{ex.defaultSets} sets</span>
                    <span className="badge badge-info">{ex.defaultReps} reps</span>
                  </div>

                  {ex.instructions && (
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.4 }}>
                      {ex.instructions.slice(0, 80)}{ex.instructions.length > 80 ? '...' : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>{editId ? 'Edit Exercise' : 'Add Exercise'}</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="form-label">Exercise Name *</label>
                <input className="input-field" placeholder="e.g. Incline Dumbbell Press" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Muscle Group *</label>
                  <select className="input-field" value={form.muscleGroup} onChange={(e) => setForm({ ...form, muscleGroup: e.target.value })}>
                    {MUSCLE_GROUPS.map((mg) => <option key={mg}>{mg}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Equipment</label>
                  <select className="input-field" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })}>
                    {EQUIPMENT_TYPES.map((eq) => <option key={eq}>{eq}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Default Sets</label>
                  <input className="input-field" type="number" min={1} max={10} value={form.defaultSets} onChange={(e) => setForm({ ...form, defaultSets: parseInt(e.target.value) || 3 })} />
                </div>
                <div>
                  <label className="form-label">Default Reps</label>
                  <input className="input-field" type="number" min={1} max={100} value={form.defaultReps} onChange={(e) => setForm({ ...form, defaultReps: parseInt(e.target.value) || 10 })} />
                </div>
              </div>
              <div>
                <label className="form-label">Instructions</label>
                <textarea className="input-field" placeholder="How to perform this exercise..." value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
              <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-accent" onClick={save} disabled={saving || !form.name}>
                {saving ? <Loader2 size={14} /> : <Check size={14} />}
                {editId ? 'Update' : 'Add Exercise'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

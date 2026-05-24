'use client'

import { Suspense } from 'react'
import WorkoutForm from './WorkoutForm'

export default function WorkoutPage() {
  return (
    <Suspense fallback={
      <div className="page-container">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="shimmer" style={{ height: 80, borderRadius: 16 }} />
          ))}
        </div>
      </div>
    }>
      <WorkoutForm />
    </Suspense>
  )
}

// src/components/RequireAuth.tsx
import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/components/AuthProvider'

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const loc = useLocation()

  if (loading) return <div className="container-xl py-16 text-slate-300">A validar sessão…</div>
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />

  return <>{children}</>
}
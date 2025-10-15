import React, { Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import '@/styles/globals.css'
import Home from '@/pages/Home'
import NotFound from '@/pages/NotFound'
import Login from "@/pages/Login";
import Recover from '@/pages/Recover'
import CheckoutSuccess from '@/pages/CheckoutSuccess'
import CheckoutCancel from '@/pages/CheckoutCancel'
import { AuthProvider } from '@/components/AuthProvider'
const Plans = React.lazy(() => import('@/pages/Plans'))
const Account = React.lazy(() => import('@/pages/Account'))
const ImtTool = React.lazy(() => import('@/pages/tools/ImtTool'))
const LtvTool = React.lazy(() => import('@/pages/tools/LtvTool'))
const RentabilidadeTool = React.lazy(() => import('@/pages/tools/RentabilidadeTool'))
const MercadoTool = React.lazy(() => import('@/pages/tools/MercadoTool'))
const CustosTool = React.lazy(() => import('@/pages/tools/CustosTool'))
const CenariosTool = React.lazy(() => import('@/pages/tools/CenariosTool'))
const GestorObras = React.lazy(() => import('@/pages/tools/GestorObras'))

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
      A carregar…
    </div>
  )
}

function withSuspense(element: React.ReactElement) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>
}

const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '*', element: <NotFound /> },
  { path: "/login", element: <Login /> },
  { path: "/recuperar", element: <Recover /> },
  { path: '/checkout/success', element: <CheckoutSuccess /> },
  { path: '/checkout/cancel', element: <CheckoutCancel /> },
  { path: '/planos', element: withSuspense(<Plans />) },
  { path: '/conta', element: withSuspense(<Account />) },
  { path: '/ferramentas/imt', element: withSuspense(<ImtTool />) },
  { path: '/ferramentas/ltv', element: withSuspense(<LtvTool />) },
  { path: '/ferramentas/roi', element: withSuspense(<RentabilidadeTool />) },
  { path: '/ferramentas/mercado', element: withSuspense(<MercadoTool />) },
  { path: '/ferramentas/custos', element: withSuspense(<CustosTool />) },
  { path: '/ferramentas/cenarios', element: withSuspense(<CenariosTool />) },
  { path: '/ferramentas/gestor-obras', element: withSuspense(<GestorObras />) },
])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
)
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import Hero from '@/sections/Hero'
import Products from '@/sections/Products'
import HowItWorks from '@/sections/HowItWorks'
import Pricing from '@/sections/Pricing'
import DemoLead from '@/sections/DemoLead'
import FAQ from '@/sections/FAQ'
import { useAuth } from '@/components/AuthProvider'
import { AccountContent } from '@/pages/Account'

export default function Home() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        A carregar a tua área…
      </div>
    )
  }

  if (!user) {
    return <PublicLanding />
  }

  return <AccountContent />
}

function PublicLanding() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-950 text-slate-100">
      <Navbar />
      <Hero />
      <HowItWorks />
      <Products />
      <DemoLead />
      <Pricing />
      <FAQ />
      <Footer />
    </div>
  )
}

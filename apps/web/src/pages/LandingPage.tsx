import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Shield, Zap, Globe, CheckCircle, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolStats } from '@/hooks/useYieldEscrow'
import { VaultPayLogo } from '@/components/VaultPayLogo'

export default function LandingPage() {
  const { isLoggedIn, login } = useAuth()
  const { data: stats } = useProtocolStats()

  // Real protocol data from the YieldEscrow contract
  const totalDeposited = stats ? (Number(stats[0]) / 1e6).toFixed(2) : '0.00'
  const totalYield = stats ? (Number(stats[1]) / 1e6).toFixed(2) : '0.00'
  const aTokenBalance = stats ? (Number(stats[2]) / 1e6).toFixed(2) : '0.00'
  const totalEscrows = stats ? stats[3].toString() : '0'

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center gap-2.5">
              <VaultPayLogo size={32} />
              <span className="font-bold text-lg tracking-tight">VaultPay</span>
            </Link>
            <nav className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm text-zinc-400 hover:text-white transition-colors">
                Features
              </a>
              <a href="#how-it-works" className="text-sm text-zinc-400 hover:text-white transition-colors">
                How it works
              </a>
            </nav>
            <div className="flex items-center gap-4">
              {isLoggedIn ? (
                <Link to="/app">
                  <Button>Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Button variant="ghost" onClick={login} className="text-zinc-400 hover:text-white">
                    Sign in
                  </Button>
                  <Button variant="gradient" onClick={login}>
                    Get started
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 text-emerald-400 text-sm font-medium mb-8 border border-emerald-500/20">
              <Zap className="w-4 h-4" />
              Powered by Polygon PoS + USDC + Aave V3
            </div>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
              Escrow that
              <span className="gradient-text block">earns yield.</span>
            </h1>
            <p className="text-xl text-zinc-400 mb-10 max-w-2xl mx-auto leading-relaxed">
              Create invoices, hold payments in escrow, and earn Aave yield while funds settle.
              Real DeFi. Real returns. Zero complexity.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="xl" variant="gradient" onClick={login} className="w-full sm:w-auto">
                Start earning
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
              <Button size="xl" variant="outline" asChild className="w-full sm:w-auto border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white">
                <a href="#how-it-works">See how it works</a>
              </Button>
            </div>
          </motion.div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-16 relative"
          >
            <div className="glass-card rounded-2xl p-8 max-w-2xl mx-auto glow-emerald">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-sm text-zinc-500 font-mono">Protocol Stats — Live</p>
                  <p className="text-2xl font-bold">${totalDeposited} USDC</p>
                  <p className="text-xs text-zinc-500">Total Deposited</p>
                </div>
                <div className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-sm font-medium border border-emerald-500/20">
                  Live on Polygon
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Total Yield Earned</span>
                  <span className="text-emerald-400 font-mono">+${totalYield}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">aToken Balance</span>
                  <span className="text-zinc-300 font-mono">${aTokenBalance}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Total Escrows</span>
                  <span className="text-zinc-300 font-mono">{totalEscrows}</span>
                </div>
              </div>
              <div className="mt-6 pt-6 border-t border-white/5">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle className="w-5 h-5" />
                  <span className="text-sm font-medium">Secured on Polygon · Aave V3 Yield</span>
                </div>
              </div>
            </div>
            {/* Decorative elements */}
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-teal-500/10 rounded-full blur-3xl" />
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              DeFi payments, simplified
            </h2>
            <p className="text-zinc-400 max-w-2xl mx-auto">
              Invoices, escrow, disputes, milestones — and yield on every dollar held.
            </p>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { icon: Zap, title: 'Instant Settlement', desc: 'Payments settle in seconds on Polygon. No 3-day holds, no chargebacks.' },
              { icon: Shield, title: 'Escrow Protection', desc: 'Funds locked in smart contract until work is delivered and approved.' },
              { icon: TrendingUp, title: 'Yield-Earning', desc: 'Escrowed USDC earns Aave V3 yield. 80% to merchant, 20% to platform.' },
              { icon: Globe, title: 'No Wallet Drama', desc: 'Sign in with email or social. We handle the blockchain complexity.' },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-[#111] rounded-2xl p-6 border border-white/5 hover:border-emerald-500/20 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-4">
                  <item.icon className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How it works
            </h2>
            <p className="text-zinc-400 max-w-2xl mx-auto">
              Get paid in three simple steps. Earn yield on every step.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { step: '01', title: 'Create invoice', desc: 'Set amount, add a memo, and get a shareable payment link.' },
              { step: '02', title: 'Client pays USDC', desc: 'Funds go into yield-earning escrow on Aave V3.' },
              { step: '03', title: 'Release + earn', desc: 'Release payment to your wallet, keep the yield earned.' },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="text-4xl font-bold gradient-text mb-4 font-mono">{item.step}</div>
                <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-zinc-400">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="bg-gradient-to-br from-emerald-600 to-teal-600 rounded-3xl p-12 text-center text-white glow-emerald"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to earn while you invoice?
            </h2>
            <p className="text-white/70 mb-8 max-w-lg mx-auto">
              Deploy your first yield-earning escrow on Polygon in under a minute.
            </p>
            <Button
              size="xl"
              variant="secondary"
              onClick={login}
              className="bg-white text-emerald-700 hover:bg-white/90"
            >
              Launch VaultPay
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2.5">
            <VaultPayLogo size={24} />
            <span className="font-semibold text-sm">VaultPay</span>
          </div>
          <p className="text-sm text-zinc-500">
            Polygon PoS · USDC · Aave V3
          </p>
        </div>
      </footer>
    </div>
  )
}

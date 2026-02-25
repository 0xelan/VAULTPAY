import { useState } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, DollarSign, Clock, CheckCircle, XCircle, RefreshCw, Plus, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { useAuth } from '@/hooks/useAuth'
import {
  useMerchantEscrows,
  useProtocolStats,
  useCreateEscrow,
} from '@/hooks/useYieldEscrow'

// Escrow status enum matching contract
enum EscrowStatus {
  Active = 0,
  Released = 1,
  Refunded = 2,
  Cancelled = 3,
}

const statusConfig: Record<EscrowStatus, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  [EscrowStatus.Active]: { label: 'Earning Yield', color: 'bg-emerald-500/10 text-emerald-400', icon: TrendingUp },
  [EscrowStatus.Released]: { label: 'Released', color: 'bg-blue-500/10 text-blue-400', icon: CheckCircle },
  [EscrowStatus.Refunded]: { label: 'Refunded', color: 'bg-yellow-500/10 text-yellow-400', icon: XCircle },
  [EscrowStatus.Cancelled]: { label: 'Cancelled', color: 'bg-zinc-500/10 text-zinc-400', icon: XCircle },
}

export default function YieldPage() {
  const { address } = useAuth()
  const { data: escrowIds, isLoading, refetch } = useMerchantEscrows(address as `0x${string}`)
  const { data: stats } = useProtocolStats()
  const { createEscrow, isPending: isCreating, isConfirming } = useCreateEscrow()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await refetch()
    setIsRefreshing(false)
  }

  const handleCreate = () => {
    if (!amount || parseFloat(amount) <= 0) return
    createEscrow(amount, description || 'Yield Escrow')
    setShowCreate(false)
    setAmount('')
    setDescription('')
  }

  // Format USDC amounts (6 decimals)
  const formatUsdc = (value: bigint | undefined) => {
    if (!value) return '0.00'
    return (Number(value) / 1e6).toFixed(2)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Yield Escrow</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Earn yield on escrowed USDC through Aave V3
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Escrow
          </Button>
        </div>
      </div>

      {/* Protocol Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <Wallet className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-sm text-zinc-400">Total Deposited</p>
                <p className="text-xl font-bold">${formatUsdc(stats?.[0])}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-zinc-400">Total Yield Earned</p>
                <p className="text-xl font-bold">${formatUsdc(stats?.[1])}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-teal-500/10 rounded-lg">
                <DollarSign className="w-5 h-5 text-teal-400" />
              </div>
              <div>
                <p className="text-sm text-zinc-400">aToken Balance</p>
                <p className="text-xl font-bold">${formatUsdc(stats?.[2])}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <Clock className="w-5 h-5 text-orange-400" />
              </div>
              <div>
                <p className="text-sm text-zinc-400">Total Escrows</p>
                <p className="text-xl font-bold">{stats?.[3]?.toString() || '0'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Escrow Modal */}
      {showCreate && (
        <Card className="border-2 border-emerald-500/20 bg-emerald-500/5">
          <CardHeader>
            <CardTitle className="text-lg">Create Yield Escrow</CardTitle>
            <CardDescription>
              USDC deposited will earn yield through Aave V3. 80% of yield goes to you, 20% to the platform.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Amount (USDC)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="100.00"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-zinc-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                step="0.01"
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Payment for services..."
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-zinc-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleCreate}
                disabled={isCreating || isConfirming || !amount}
              >
                {isCreating ? 'Creating...' : isConfirming ? 'Confirming...' : 'Create Escrow'}
              </Button>
              <Button variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Escrow List */}
      <Card>
        <CardHeader>
          <CardTitle>Your Escrows</CardTitle>
          <CardDescription>
            Escrows you've created. Payers can fund them, and USDC earns yield while escrowed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!escrowIds || escrowIds.length === 0 ? (
            <div className="text-center py-12">
              <TrendingUp className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-zinc-400">No escrows yet</h3>
              <p className="text-sm text-zinc-500 mt-1">
                Create a yield-earning escrow to get started
              </p>
              <Button className="mt-4" onClick={() => setShowCreate(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create First Escrow
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {escrowIds.map((id) => (
                <EscrowRow key={id.toString()} escrowId={id} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* How it works */}
      <Card>
        <CardHeader>
          <CardTitle>How Yield Escrow Works</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-xl font-bold text-emerald-400 font-mono">1</span>
              </div>
              <h3 className="font-medium text-white">Create Escrow</h3>
              <p className="text-sm text-zinc-400 mt-1">
                Merchant creates an escrow with the payment amount
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-xl font-bold text-emerald-400 font-mono">2</span>
              </div>
              <h3 className="font-medium text-white">Fund & Earn</h3>
              <p className="text-sm text-zinc-400 mt-1">
                Payer deposits USDC, which is automatically supplied to Aave V3 to earn yield
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-xl font-bold text-emerald-400 font-mono">3</span>
              </div>
              <h3 className="font-medium text-white">Release + Yield</h3>
              <p className="text-sm text-zinc-400 mt-1">
                Merchant releases escrow: gets principal + 80% of yield earned
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// Individual escrow row component
function EscrowRow({ escrowId }: { escrowId: bigint }) {
  const { data: escrow } = useEscrowDetails(escrowId)
  
  if (!escrow) return null

  const status = escrow.status as EscrowStatus
  const config = statusConfig[status] || statusConfig[EscrowStatus.Active]
  const Icon = config.icon
  const amount = (Number(escrow.principal) / 1e6).toFixed(2)
  const date = new Date(Number(escrow.createdAt) * 1000).toLocaleDateString()

  return (
    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg hover:bg-white/[0.07] transition-colors">
      <div className="flex items-center gap-4">
        <div className={`p-2 rounded-lg ${config.color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <p className="font-medium text-white">
            Escrow #{escrowId.toString()}
          </p>
          <p className="text-sm text-zinc-500">
            {escrow.description || 'No description'} · {date}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-semibold text-white">${amount}</p>
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
          {config.label}
        </span>
      </div>
    </div>
  )
}

// Helper hook for individual escrow details
function useEscrowDetails(escrowId: bigint) {
  return useReadContractWithId(escrowId)
}

// Inline read contract for escrow details
import { useReadContract } from 'wagmi'
import { config as appConfig } from '../config'
import { VAULTPAY_YIELD_ESCROW_ABI } from '../abi/v2contracts'

function useReadContractWithId(escrowId: bigint) {
  return useReadContract({
    address: appConfig.yieldEscrowAddress as `0x${string}`,
    abi: VAULTPAY_YIELD_ESCROW_ABI,
    functionName: 'getEscrow',
    args: [escrowId],
    query: {
      enabled: !!escrowId,
    },
  })
}
